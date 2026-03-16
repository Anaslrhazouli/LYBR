import { HeartFilled, HeartOutline } from './icons';
import { ICON_MAP } from './SaveToListModal';

/**
 * Reusable heart/list-icon button for favoriting studios.
 * - isFavorited: in default "Favoris" list → FILLED solid heart (accent red)
 * - listIcon: in a custom list (not Favoris) → shows that list's icon (primary)
 *   clicking removes from that list
 * - neither: outline heart (muted, hover only on cards)
 */
function FavoriteButton({ isFavorited, listIcon, onToggle, onRemoveFromList, onSaveToList, size = 'md', className = '' }) {
  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-9 h-9',
    lg: 'w-10 h-10',
  };

  const iconSizes = {
    sm: 'w-3.5 h-3.5',
    md: 'w-4 h-4',
    lg: 'w-[18px] h-[18px]',
  };

  const handleClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (listIcon && !isFavorited && onRemoveFromList) {
      // Studio is in a custom list but not favorites — click removes from that list
      onRemoveFromList();
    } else {
      // Toggle favorites (add/remove from default list)
      onToggle?.();
    }
  };

  const handleContextMenu = (e) => {
    if (onSaveToList) {
      e.preventDefault();
      e.stopPropagation();
      onSaveToList();
    }
  };

  // Determine which icon to render
  let IconComponent;
  let iconColor;

  if (isFavorited) {
    // In default Favoris list → FILLED solid heart, accent color
    IconComponent = HeartFilled;
    iconColor = 'text-accent';
  } else if (listIcon) {
    // In a custom list but not Favoris → show that list's icon
    IconComponent = ICON_MAP[listIcon] || HeartFilled;
    iconColor = 'text-primary';
  } else {
    // Not in any list → outline heart
    IconComponent = HeartOutline;
    iconColor = 'text-dark/40';
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      onContextMenu={handleContextMenu}
      className={`${sizeClasses[size]} rounded-lg bg-white/92 backdrop-blur-sm shadow-sm flex items-center justify-center transition-all duration-200 hover:bg-white hover:shadow-md active:scale-90 ${className}`}
      title={isFavorited ? 'Retirer des favoris' : 'Ajouter aux favoris'}
    >
      <IconComponent className={`${iconSizes[size]} ${iconColor}`} />
    </button>
  );
}

export default FavoriteButton;
