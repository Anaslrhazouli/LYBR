import {
  Heart, Star, MusicNote, Microphone, Headphones, LocationDot, Calendar, Guitar,
} from '../components/icons';

export const LIST_ICON_OPTIONS = [
  { name: 'Heart', Component: Heart },
  { name: 'Star', Component: Star },
  { name: 'MusicNote', Component: MusicNote },
  { name: 'Microphone', Component: Microphone },
  { name: 'Headphones', Component: Headphones },
  { name: 'LocationDot', Component: LocationDot },
  { name: 'Calendar', Component: Calendar },
  { name: 'Guitar', Component: Guitar },
];

export const LIST_ICON_MAP: Record<string, typeof Heart> = Object.fromEntries(
  LIST_ICON_OPTIONS.map((i) => [i.name, i.Component])
);

export function getIconComponent(iconName: string | null | undefined) {
  if (!iconName) return null;
  return LIST_ICON_MAP[iconName] ?? null;
}
