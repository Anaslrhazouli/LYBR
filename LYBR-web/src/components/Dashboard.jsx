import { useState, useEffect } from 'react'
import StudioList from './StudioList'
import CreateStudio from './CreateStudio'
import { Button } from './ui'

function Dashboard({ user, token, onLogout }) {
  const [currentView, setCurrentView] = useState('studios')
  const [studios, setStudios] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStudios()
  }, [])

  const fetchStudios = async () => {
    try {
      const response = await fetch('http://localhost:3000/studios')
      if (response.ok) {
        const data = await response.json()
        setStudios(data)
      }
    } catch (error) {
      console.error('Error fetching studios:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleStudioCreated = () => {
    setCurrentView('studios')
    fetchStudios()
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <h1 className="text-2xl font-bold text-bleu tracking-wider">LYBR</h1>
            <div className="flex items-center gap-4">
              <span className="text-sm text-text font-medium">{user.name}</span>
              {user.role === 'host' && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setCurrentView(currentView === 'create' ? 'studios' : 'create')}
                >
                  {currentView === 'create' ? 'View Studios' : 'Create Studio'}
                </Button>
              )}
              <Button
                variant="secondary"
                size="sm"
                onClick={onLogout}
              >
                Logout
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-10">
        {currentView === 'studios' ? (
          <StudioList studios={studios} loading={loading} />
        ) : (
          <CreateStudio token={token} onStudioCreated={handleStudioCreated} />
        )}
      </main>
    </div>
  )
}

export default Dashboard
