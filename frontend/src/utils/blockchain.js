import { ethers } from 'ethers'

// Wait for MetaMask to be ready
const waitForMetaMask = () => {
  return new Promise((resolve, reject) => {
    if (typeof window.ethereum !== 'undefined') {
      resolve(window.ethereum)
    } else {
      let attempts = 0
      const maxAttempts = 50
      
      const interval = setInterval(() => {
        attempts++
        
        if (typeof window.ethereum !== 'undefined') {
          clearInterval(interval)
          resolve(window.ethereum)
        } else if (attempts >= maxAttempts) {
          clearInterval(interval)
          reject(new Error('MetaMask not detected. Please install MetaMask browser extension.'))
        }
      }, 100)
    }
  })
}

export const getProvider = async () => {
  await waitForMetaMask()
  
  if (window.ethereum) {
    // ALWAYS create a fresh provider
    return new ethers.BrowserProvider(window.ethereum)
  }
  throw new Error("Please install MetaMask!")
}

export const getSigner = async () => {
  // Create fresh provider every time
  const provider = await getProvider()
  return await provider.getSigner()
}

export const getContract = async () => {
  try {
    // IMPORTANT: Get fresh signer (which gets fresh provider)
    const signer = await getSigner()
    
    // Verify we're on the correct network
    const network = await signer.provider.getNetwork()
    console.log("Provider network chainId:", network.chainId.toString())
    
    if (network.chainId !== 1337n) {
      throw new Error(`Wrong network! Expected chainId 1337, got ${network.chainId}. Please switch to Localhost 8545 in MetaMask.`)
    }
    
    // Import contract files
    let contractAddress, abi
    
    try {
      const contractAddressModule = await import('../contracts/contract-address.json')
      const AttendanceSystemModule = await import('../contracts/AttendanceSystem.json')
      
      contractAddress = contractAddressModule.default?.AttendanceSystem || contractAddressModule.AttendanceSystem
      abi = AttendanceSystemModule.default?.abi || AttendanceSystemModule.abi
    } catch (importError) {
      console.error("Error importing contract files:", importError)
      throw new Error("Contract files not found. Please make sure the contract is deployed.")
    }
    
    if (!contractAddress) {
      throw new Error("Contract address not found in contract-address.json")
    }
    
    if (!abi) {
      throw new Error("Contract ABI not found in AttendanceSystem.json")
    }
    
    console.log("Contract address:", contractAddress)
    console.log("ABI loaded successfully")
    
    // Verify contract exists at this address on current network
    const code = await signer.provider.getCode(contractAddress)
    if (code === '0x') {
      throw new Error(`No contract found at address ${contractAddress} on current network (chainId: ${network.chainId}). Make sure blockchain is running and contract is deployed.`)
    }
    
    console.log("Contract verified on network")
    
    return new ethers.Contract(contractAddress, abi, signer)
  } catch (error) {
    console.error("Error getting contract:", error)
    throw error
  }
}

export const connectWallet = async () => {
  try {
    await waitForMetaMask()
    
    if (!window.ethereum) {
      throw new Error("MetaMask not detected. Please install MetaMask browser extension and refresh the page.")
    }
    
    const accounts = await window.ethereum.request({ 
      method: 'eth_requestAccounts' 
    })
    
    return accounts[0]
  } catch (error) {
    console.error("Error connecting wallet:", error)
    throw error
  }
}

export const checkIfWalletIsConnected = async () => {
  try {
    await waitForMetaMask()
    
    if (!window.ethereum) return null
    
    const accounts = await window.ethereum.request({ 
      method: 'eth_accounts' 
    })
    
    if (accounts.length > 0) {
      return accounts[0]
    }
    return null
  } catch (error) {
    console.error("Error checking wallet connection:", error)
    return null
  }
}

export const formatDate = (timestamp) => {
  const date = new Date(timestamp * 1000)
  return date.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  })
}

export const getTodayTimestamp = () => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.floor(today.getTime() / 1000)
}

export const getDateFromTimestamp = (timestamp) => {
  return new Date(timestamp * 1000)
}