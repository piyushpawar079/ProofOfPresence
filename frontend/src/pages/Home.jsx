import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { connectWallet, getContract } from '../utils/blockchain'
import Loading from '../components/Loading'

const Home = ({ setAccount, setUserRole }) => {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [showRegister, setShowRegister] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    role: '2'
  })

  const handleConnectWallet = async () => {
  try {
    setLoading(true)
    
    // Step 1: Request account access
    const account = await connectWallet()
    console.log("Connected account:", account)
    
    // Step 2: Verify and switch to correct network
    const chainId = await window.ethereum.request({ method: 'eth_chainId' })
    console.log("Current chainId:", chainId)
    
    if (chainId !== '0x539') { // 0x539 is hex for 1337
      console.log("Wrong network, switching to Localhost 8545...")
      try {
        await window.ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: '0x539' }], // 1337 in hex
        })
        console.log("Switched to Localhost 8545")
      } catch (switchError) {
        // This error code indicates that the chain has not been added to MetaMask
        if (switchError.code === 4902) {
          alert("Please add Localhost 8545 network to MetaMask first!")
        } else {
          console.error("Failed to switch network:", switchError)
          alert("Please switch to Localhost 8545 network in MetaMask")
        }
        setLoading(false)
        return
      }
    }
    
    // Step 3: Set account
    setAccount(account)
    
    // Step 4: Wait a moment for network to stabilize
    await new Promise(resolve => setTimeout(resolve, 500))
    
    // Step 5: Check if user is registered
    console.log("Getting contract...")
    const contract = await getContract()
    console.log("Contract obtained, calling getUser...")
    
    const user = await contract.getUser(account)
    console.log("User data:", user)
    
    if (user[3]) { // isRegistered
      setUserRole(Number(user[2]))
      if (Number(user[2]) === 1) {
        navigate('/teacher')
      } else if (Number(user[2]) === 2) {
        navigate('/student')
      }
    } else {
      setShowRegister(true)
    }
  } catch (error) {
    console.error("Error connecting wallet:", error)
    alert("Error connecting wallet: " + error.message)
  } finally {
    setLoading(false)
  }
}

  const handleRegister = async (e) => {
    e.preventDefault()
    try {
      setLoading(true)
      const contract = await getContract()
      const tx = await contract.registerUser(
        formData.name,
        formData.email,
        parseInt(formData.role)
      )
      
      await tx.wait()
      alert("Registration successful!")
      
      setUserRole(parseInt(formData.role))
      if (parseInt(formData.role) === 1) {
        navigate('/teacher')
      } else {
        navigate('/student')
      }
    } catch (error) {
      console.error("Error registering:", error)
      alert("Error during registration. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <Loading message="Processing..." />
  }

  if (showRegister) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-purple-50 to-pink-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full">
          <h2 className="text-3xl font-bold text-gray-800 mb-6 text-center">
            Complete Registration
          </h2>
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Full Name
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="Enter your full name"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email Address
              </label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                placeholder="Enter your email"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Register as
              </label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({...formData, role: e.target.value})}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              >
                <option value="2">Student</option>
                <option value="1">Teacher</option>
              </select>
            </div>
            
            <button
              type="submit"
              className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-3 rounded-lg font-semibold hover:from-indigo-700 hover:to-purple-700 transition duration-200 transform hover:scale-105"
            >
              Register
            </button>
          </form>

          
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-100 via-purple-50 to-pink-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center">
          <h1 className="text-5xl md:text-6xl font-bold text-gray-900 mb-6">
            Blockchain Attendance System
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
            A decentralized, transparent, and tamper-proof attendance tracking system 
            built on Ethereum blockchain technology.
          </p>
          
          <button
            onClick={handleConnectWallet}
            className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-8 py-4 rounded-lg text-lg font-semibold hover:from-indigo-700 hover:to-purple-700 transition duration-200 transform hover:scale-105 shadow-lg"
          >
            Connect MetaMask Wallet
          </button>
        </div>

        <div className="mt-20 grid md:grid-cols-3 gap-8">
          <div className="bg-white rounded-xl shadow-lg p-6 transform hover:scale-105 transition duration-200">
            <div className="w-12 h-12 bg-indigo-100 rounded-lg flex items-center justify-center mb-4">
              <svg className="w-6 h-6 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Secure & Immutable</h3>
            <p className="text-gray-600">
              Attendance records stored on blockchain cannot be altered or deleted, ensuring complete data integrity.
            </p>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 transform hover:scale-105 transition duration-200">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
              <svg className="w-6 h-6 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Transparent</h3>
            <p className="text-gray-600">
              All stakeholders can verify attendance records, promoting trust and accountability.
            </p>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6 transform hover:scale-105 transition duration-200">
            <div className="w-12 h-12 bg-pink-100 rounded-lg flex items-center justify-center mb-4">
              <svg className="w-6 h-6 text-pink-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Real-time Access</h3>
            <p className="text-gray-600">
              Instant access to attendance data for both teachers and students from anywhere.
            </p>
          </div>
        </div>

        <div className="mt-16 bg-white rounded-xl shadow-lg p-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-6 text-center">How It Works</h2>
          <div className="grid md:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-indigo-600 text-white rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
                1
              </div>
              <h4 className="font-semibold text-gray-900 mb-2">Connect Wallet</h4>
              <p className="text-sm text-gray-600">Connect your MetaMask wallet to get started</p>
            </div>
            
            <div className="text-center">
              <div className="w-16 h-16 bg-purple-600 text-white rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
                2
              </div>
              <h4 className="font-semibold text-gray-900 mb-2">Register</h4>
              <p className="text-sm text-gray-600">Register as a teacher or student</p>
            </div>
            
            <div className="text-center">
              <div className="w-16 h-16 bg-pink-600 text-white rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
                3
              </div>
              <h4 className="font-semibold text-gray-900 mb-2">Manage Classes</h4>
              <p className="text-sm text-gray-600">Teachers create classes, students enroll</p>
            </div>
            
            <div className="text-center">
              <div className="w-16 h-16 bg-indigo-600 text-white rounded-full flex items-center justify-center mx-auto mb-4 text-2xl font-bold">
                4
              </div>
              <h4 className="font-semibold text-gray-900 mb-2">Track Attendance</h4>
              <p className="text-sm text-gray-600">Mark and view attendance on blockchain</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Home