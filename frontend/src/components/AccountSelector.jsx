import React, { useState, useEffect } from 'react'

const AccountSelector = ({ currentAccount, onSelectAccount }) => {
  const [accounts, setAccounts] = useState([])
  const [loading, setLoading] = useState(false)

  // Hardhat default accounts for easy switching
  const testAccounts = [
    {
      name: 'Teacher Account',
      address: '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266',
      privateKey: '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80',
      role: 'Teacher',
      color: 'blue'
    },
    {
      name: 'Student Account 1',
      address: '0x70997970C51812dc3A010C7d01b50e0d17dc79C8',
      privateKey: '0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d',
      role: 'Student',
      color: 'green'
    },
    {
      name: 'Student Account 2',
      address: '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC',
      privateKey: '0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a',
      role: 'Student',
      color: 'green'
    }
  ]

  useEffect(() => {
    loadAccounts()
  }, [])

  const loadAccounts = async () => {
    try {
      const accs = await window.ethereum.request({ method: 'eth_accounts' })
      setAccounts(accs)
    } catch (error) {
      console.error('Error loading accounts:', error)
    }
  }

  const handleSwitchAccount = async (targetAddress) => {
    try {
      setLoading(true)
      
      // Request account change in MetaMask
      await window.ethereum.request({
        method: 'wallet_requestPermissions',
        params: [{ eth_accounts: {} }]
      })
      
      // The accountsChanged event will trigger automatically
      
    } catch (error) {
      console.error('Error switching account:', error)
      alert('Please switch account manually in MetaMask')
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text)
    alert('Address copied to clipboard!')
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <h3 className="text-lg font-bold text-gray-900 mb-4">Quick Account Switch</h3>
      <p className="text-sm text-gray-600 mb-4">
        Click "Switch" to change to a different test account
      </p>

      <div className="space-y-3">
        {testAccounts.map((acc, index) => (
          <div
            key={index}
            className={`border-2 rounded-lg p-4 ${
              currentAccount?.toLowerCase() === acc.address.toLowerCase()
                ? 'border-indigo-500 bg-indigo-50'
                : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="flex items-center space-x-2 mb-2">
                  <h4 className="font-semibold text-gray-900">{acc.name}</h4>
                  <span className={`text-xs px-2 py-1 rounded bg-${acc.color}-100 text-${acc.color}-800`}>
                    {acc.role}
                  </span>
                </div>
                <p className="text-xs text-gray-600 font-mono mb-2">{acc.address}</p>
                {currentAccount?.toLowerCase() === acc.address.toLowerCase() && (
                  <span className="text-xs text-indigo-600 font-semibold">✓ Currently Active</span>
                )}
              </div>
              
              <div className="flex flex-col space-y-2">
                {currentAccount?.toLowerCase() !== acc.address.toLowerCase() && (
                  <button
                    onClick={() => handleSwitchAccount(acc.address)}
                    disabled={loading}
                    className="bg-indigo-600 text-white px-3 py-1 rounded text-sm hover:bg-indigo-700 disabled:bg-gray-400"
                  >
                    Switch
                  </button>
                )}
                <button
                  onClick={() => copyToClipboard(acc.address)}
                  className="bg-gray-200 text-gray-700 px-3 py-1 rounded text-sm hover:bg-gray-300"
                >
                  Copy
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
        <p className="text-sm text-yellow-800">
          <strong>Tip:</strong> After switching accounts, refresh the page to see the updated dashboard.
        </p>
      </div>
    </div>
  )
}

export default AccountSelector