import { Card } from './ui'

function StudioList({ studios, loading }) {
  if (loading) {
    return (
      <div className="text-center py-20">
        <p className="text-grey text-base">Loading studios...</p>
      </div>
    )
  }

  if (studios.length === 0) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-semibold text-text mb-3">No studios available</h2>
        <p className="text-grey">Be the first to create a studio!</p>
      </div>
    )
  }

  return (
    <div className="w-full">
      <h2 className="text-3xl font-semibold text-text mb-8">Available Studios</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {studios.map((studio) => (
          <Card key={studio.id} className="overflow-hidden hover:shadow-lg transition-shadow">
            {studio.images && studio.images.length > 0 && (
              <div className="w-full h-48 bg-gray-100">
                <img 
                  src={studio.images[0]} 
                  alt={studio.name}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div className="p-5 space-y-4">
              <div>
                <h3 className="text-xl font-semibold text-text mb-2">{studio.name}</h3>
                {studio.description && (
                  <p className="text-sm text-grey line-clamp-2 leading-relaxed">
                    {studio.description}
                  </p>
                )}
              </div>
              <div className="flex justify-between items-center pt-4 border-t border-gray-200">
                {studio.priceHour && (
                  <span className="text-lg font-semibold text-bleu">
                    ${studio.priceHour}/hour
                  </span>
                )}
                <span className="text-xs text-grey">
                  by {studio.host?.name || 'Unknown'}
                </span>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}

export default StudioList
