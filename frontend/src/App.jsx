import React, { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { checkIfWalletIsConnected, getContract } from './utils/blockchain'
import Navbar from './components/Navbar'
import Home from './pages/Home'
import TeacherDashboard from './pages/TeacherDashboard'
import StudentDashboard from './pages/StudentDashboard'
import Loading from './components/Loading'

function App() {
  const [account, setAccount] = useState(null)
  const [userRole, setUserRole] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    checkConnection()
    
    // Listen for account changes in MetaMask
    if (window.ethereum) {
      window.ethereum.on('accountsChanged', handleAccountsChanged)
      window.ethereum.on('chainChanged', () => window.location.reload())
    }
    
    return () => {
      if (window.ethereum) {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged)
      }
    }
  }, [])

  const handleAccountsChanged = async (accounts) => {
    if (accounts.length === 0) {
      // User disconnected wallet
      handleLogout()
    } else if (accounts[0] !== account) {
      // User switched account in MetaMask
      console.log('Account changed to:', accounts[0])
      await switchToAccount(accounts[0])
    }
  }

  const switchToAccount = async (newAccount) => {
    try {
      setLoading(true)
      setAccount(newAccount)
      
      // Check if new account is registered
      const contract = await getContract()
      const user = await contract.getUser(newAccount)
      
      if (user[3]) { // isRegistered
        setUserRole(Number(user[2]))
      } else {
        setUserRole(0) // Not registered
      }
    } catch (error) {
      console.error("Error switching account:", error)
      setUserRole(0)
    } finally {
      setLoading(false)
    }
  }

  const checkConnection = async () => {
    try {
      const connectedAccount = await checkIfWalletIsConnected()
      
      if (connectedAccount) {
        setAccount(connectedAccount)
        
        const contract = await getContract()
        const user = await contract.getUser(connectedAccount)
        
        if (user[3]) {
          setUserRole(Number(user[2]))
        }
      }
    } catch (error) {
      console.error("Error checking connection:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    setAccount(null)
    setUserRole(0)
    window.location.href = '/'
  }

  const handleSwitchAccount = async () => {
    try {
      setLoading(true)
      // Request MetaMask to show account selection
      const accounts = await window.ethereum.request({
        method: 'wallet_requestPermissions',
        params: [{ eth_accounts: {} }]
      }).then(() => 
        window.ethereum.request({ method: 'eth_requestAccounts' })
      )
      
      if (accounts && accounts.length > 0) {
        await switchToAccount(accounts[0])
      }
    } catch (error) {
      console.error("Error switching account:", error)
      alert("Error switching account. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return <Loading message="Initializing..." />
  }

  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <Navbar 
          account={account} 
          userRole={userRole} 
          onLogout={handleLogout}
          onSwitchAccount={handleSwitchAccount}
        />
        
        <Routes>
          <Route 
            path="/" 
            element={<Home setAccount={setAccount} setUserRole={setUserRole} />} 
          />
          
          <Route 
            path="/teacher" 
            element={
              userRole === 1 ? (
                <TeacherDashboard account={account} />
              ) : (
                <Navigate to="/" replace />
              )
            } 
          />
          
          <Route 
            path="/student" 
            element={
              userRole === 2 ? (
                <StudentDashboard account={account} />
              ) : (
                <Navigate to="/" replace />
              )
            } 
          />
          
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </Router>
  )
}

export default App