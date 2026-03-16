/**
 * LYBR Mobile Icon System
 * Centralized Font Awesome icons for consistent usage across the app
 * 
 * ⚠️ STRICT RULE: NEVER create inline SVGs. Always import icons from this file.
 * If an icon doesn't exist, add it here first, then import and use it.
 */

import React from 'react';
import { View } from 'react-native';
import { FontAwesomeIcon } from '@fortawesome/react-native-fontawesome';
import {
  // Studio & Music Icons
  faMusic,
  faMicrophone,
  faSliders,
  faStar,
  faHeadphones,
  faLightbulb,
  faCircleCheck,
  faGuitar,
  faRecordVinyl,
  faDrum,
  faCompactDisc,
  faVolumeHigh,
  faWifi,
  faSnowflake,
  faCouch,
  faMugHot,
  faSquareParking,
  faWheelchair,
  faKey,
  faShieldHalved,
  faDesktop,
  faPlug,
  faCircle,
  faWrench,
  faTableCellsLarge,
  faKeyboard,
  // Notification Icons
  faBell,
  faCalendarPlus,
  faCircleXmark,
  faClock,
  faCheck,
  faCheckDouble,
  faTrash,
  // UI Icons
  faXmark,
  faChevronLeft,
  faChevronRight,
  faPhone,
  faChevronDown,
  faChevronUp,
  faArrowLeft,
  faArrowRight,
  faMagnifyingGlass,
  faFilter,
  faLocationDot,
  faMoneyBill,
  faCalendar,
  faCalendarDays,
  faList,
  faPen,
  faPlus,
  faMinus,
  faShare,
  faUser,
  faEnvelope,
  faLock,
  faSpinner,
  faEllipsisVertical,
  faCircleInfo,
  faEye,
  faEyeSlash,
  faCamera,
  faGlobe,
  faQuestionCircle,
  faSignOutAlt,
  faImage,
  // Payment Icons
  faCreditCard,
  faMoneyCheckDollar,
  faReceipt,
  faExclamationTriangle,
  faEuroSign,
  // Payout Icons
  faBuildingColumns,
  faWallet,
  faArrowTrendUp,
  faCircleExclamation,
  faLink,
  faHouse,
  faFileLines,
  faCommentDots,
  faMapLocationDot,
  faQrcode,
  faHeart,
} from '@fortawesome/free-solid-svg-icons';
import {
  faHeart as faHeartRegular,
  faStar as faStarRegular,
  faBell as faBellRegular,
  faCalendar as faCalendarRegular,
  faFileLines as faFileLinesRegular,
  faCommentDots as faCommentDotsRegular,
  faUser as faUserRegular,
  faBuilding as faBuildingRegular,
} from '@fortawesome/free-regular-svg-icons';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';

// Type for icon props
interface IconProps {
  size?: number;
  color?: string;
  style?: object;
}

// Helper to create icon components with proper flex constraints
const createIcon = (icon: IconDefinition) => {
  return ({ size = 20, color, style }: IconProps) => (
    <View style={{ width: size, height: size, flexShrink: 0, alignItems: 'center', justifyContent: 'center' }}>
      <FontAwesomeIcon icon={icon} size={size} color={color} style={style} />
    </View>
  );
};

// ============================================
// Studio & Music Icons
// ============================================
export const MusicNote = createIcon(faMusic);
export const Microphone = createIcon(faMicrophone);
export const MixerSliders = createIcon(faSliders);
export const Headphones = createIcon(faHeadphones);
export const Guitar = createIcon(faGuitar);
export const RecordVinyl = createIcon(faRecordVinyl);
export const Drum = createIcon(faDrum);
export const CompactDisc = createIcon(faCompactDisc);
export const VolumeHigh = createIcon(faVolumeHigh);
export const Keyboard = createIcon(faKeyboard);

// ============================================
// Amenities Icons
// ============================================
export const Wifi = createIcon(faWifi);
export const Snowflake = createIcon(faSnowflake);
export const Couch = createIcon(faCouch);
export const Coffee = createIcon(faMugHot);
export const Parking = createIcon(faSquareParking);
export const Wheelchair = createIcon(faWheelchair);
export const KeyIcon = createIcon(faKey);
export const Shield = createIcon(faShieldHalved);

// ============================================
// Tech Icons
// ============================================
export const Desktop = createIcon(faDesktop);
export const Plug = createIcon(faPlug);
export const Circle = createIcon(faCircle);
export const Wrench = createIcon(faWrench);
export const Grid = createIcon(faTableCellsLarge);

// ============================================
// Rating & Feedback Icons
// ============================================
export const Star = createIcon(faStar);
export const StarOutline = createIcon(faStarRegular);

// ============================================
// UI & Navigation Icons
// ============================================
export const Lightbulb = createIcon(faLightbulb);
export const CheckCircle = createIcon(faCircleCheck);
export const Xmark = createIcon(faXmark);
export const ChevronLeft = createIcon(faChevronLeft);
export const ChevronRight = createIcon(faChevronRight);
export const ChevronDown = createIcon(faChevronDown);
export const ChevronUp = createIcon(faChevronUp);
export const ArrowLeft = createIcon(faArrowLeft);
export const ArrowRight = createIcon(faArrowRight);
export const Search = createIcon(faMagnifyingGlass);
export const Filter = createIcon(faFilter);
export const LocationDot = createIcon(faLocationDot);
export const MoneyBill = createIcon(faMoneyBill);
export const Calendar = createIcon(faCalendar);
export const CalendarOutline = createIcon(faCalendarRegular);
export const CalendarDays = createIcon(faCalendarDays);
export const List = createIcon(faList);
export const Pen = createIcon(faPen);
export const Plus = createIcon(faPlus);
export const Minus = createIcon(faMinus);
export const Heart = createIcon(faHeartRegular);
export const HeartFilled = createIcon(faHeart);
export const HeartOutline = createIcon(faHeartRegular);
export const Share = createIcon(faShare);
export const User = createIcon(faUser);
export const Envelope = createIcon(faEnvelope);
export const Lock = createIcon(faLock);
export const Phone = createIcon(faPhone);
export const EllipsisVertical = createIcon(faEllipsisVertical);
export const CircleInfo = createIcon(faCircleInfo);
export const Eye = createIcon(faEye);
export const EyeSlash = createIcon(faEyeSlash);
export const Camera = createIcon(faCamera);
export const Globe = createIcon(faGlobe);
export const QuestionCircle = createIcon(faQuestionCircle);
export const SignOut = createIcon(faSignOutAlt);
export const ImageIcon = createIcon(faImage);
export const MapLocationDot = createIcon(faMapLocationDot);
export const CommentDots = createIcon(faCommentDots);
export const QrCode = createIcon(faQrcode);

// Spinner with animation (Note: animation handled by parent)
export const Spinner = createIcon(faSpinner);

// ============================================
// Notification Icons
// ============================================
export const Bell = createIcon(faBell);
export const BellOutline = createIcon(faBellRegular);
export const CalendarPlus = createIcon(faCalendarPlus);
export const CircleXmark = createIcon(faCircleXmark);
export const CircleCheck = createIcon(faCircleCheck);
export const Clock = createIcon(faClock);
export const Check = createIcon(faCheck);
export const CheckDouble = createIcon(faCheckDouble);
export const Trash = createIcon(faTrash);

// ============================================
// Payment Icons
// ============================================
export const CreditCard = createIcon(faCreditCard);
export const MoneyCheck = createIcon(faMoneyCheckDollar);
export const MoneyBillTransfer = createIcon(faMoneyCheckDollar); // Alias for money transfer icon
export const Receipt = createIcon(faReceipt);
export const AlertTriangle = createIcon(faExclamationTriangle);
export const Euro = createIcon(faEuroSign);

// ============================================
// Payout Icons
// ============================================
export const Bank = createIcon(faBuildingColumns);
export const Wallet = createIcon(faWallet);
export const TrendUp = createIcon(faArrowTrendUp);
export const CircleExclamation = createIcon(faCircleExclamation);
export const LinkIcon = createIcon(faLink);

// ============================================
// Aliases (for consistency with different naming conventions)
// ============================================
export const CircleQuestion = createIcon(faQuestionCircle);
export const RightFromBracket = createIcon(faSignOutAlt);

// ============================================
// Tab Bar Icons (for navigation)
// ============================================
export const TabDiscover = createIcon(faHouse);
export const TabBookings = createIcon(faFileLines);
export const TabNotifications = createIcon(faCommentDots);
export const TabProfile = createIcon(faUser);

// Inactive/Active variants if needed
export const TabDiscoverOutline = createIcon(faHouse); // House doesn't have regular, using solid for both or find alternative
export const TabBookingsOutline = createIcon(faFileLinesRegular);
export const TabNotificationsOutline = createIcon(faCommentDotsRegular);
export const TabProfileOutline = createIcon(faUserRegular);

// ============================================
// Host Tab Bar Icons
// ============================================
export const Building = createIcon(faBuildingRegular);
export const TabHostStudios = createIcon(faBuildingRegular);
export const TabHostStudiosOutline = createIcon(faBuildingRegular);
export const TabHostSlots = createIcon(faCalendarPlus);
export const TabHostSlotsOutline = createIcon(faCalendarPlus);

// ============================================
// Export raw icons for custom usage
// ============================================
export const icons = {
  // Music
  faMusic,
  faMicrophone,
  faSliders,
  faHeadphones,
  faGuitar,
  faRecordVinyl,
  faDrum,
  faCompactDisc,
  faVolumeHigh,
  faKeyboard,
  // Amenities
  faWifi,
  faSnowflake,
  faCouch,
  faMugHot,
  faSquareParking,
  faWheelchair,
  faKey,
  faShieldHalved,
  // Tech
  faDesktop,
  faPlug,
  faCircle,
  faWrench,
  faTableCellsLarge,
  // Rating
  faStar,
  faStarRegular,
  // UI
  faLightbulb,
  faCircleCheck,
  faXmark,
  faChevronLeft,
  faChevronRight,
  faChevronDown,
  faChevronUp,
  faArrowLeft,
  faArrowRight,
  faMagnifyingGlass,
  faFilter,
  faLocationDot,
  faMoneyBill,
  faCalendar,
  faCalendarDays,
  faList,
  faPen,
  faPlus,
  faMinus,
  faHeartRegular,
  faShare,
  faUser,
  faEnvelope,
  faLock,
  faSpinner,
  faEllipsisVertical,
  faCircleInfo,
  faEye,
  faEyeSlash,
  faCamera,
  faGlobe,
  faQuestionCircle,
  faSignOutAlt,
  faQrcode,
  // Notifications
  faBell,
  faBellRegular,
  faCalendarPlus,
  faCircleXmark,
  faClock,
  faCheck,
  faCheckDouble,
  faTrash,
  // Payment
  faCreditCard,
  faMoneyCheckDollar,
  faReceipt,
  faExclamationTriangle,
  faEuroSign,
  // Payout
  faBuildingColumns,
  faWallet,
  faArrowTrendUp,
  faCircleExclamation,
  faLink,
  faMapLocationDot,
};
