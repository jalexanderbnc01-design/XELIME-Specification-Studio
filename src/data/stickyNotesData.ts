import { StickyNoteItem, StickyNoteThemeId } from '../types/spec';

export interface StickyNoteThemeConfig {
  id: StickyNoteThemeId;
  name: string;
  accent: string;
  bg: string;
  hoverBg: string;
}

export const STICKY_NOTE_THEMES: Record<StickyNoteThemeId, StickyNoteThemeConfig> = {
  purple: {
    id: 'purple',
    name: 'Lavender',
    accent: '#c58af9',
    bg: '#533f68',
    hoverBg: '#5c4673',
  },
  yellow: {
    id: 'yellow',
    name: 'Yellow',
    accent: '#fde293',
    bg: '#544a2e',
    hoverBg: '#5e5334',
  },
  green: {
    id: 'green',
    name: 'Mint Green',
    accent: '#81c995',
    bg: '#324d3b',
    hoverBg: '#395743',
  },
  blue: {
    id: 'blue',
    name: 'Sky Blue',
    accent: '#8ab4f8',
    bg: '#334766',
    hoverBg: '#3a5173',
  },
  pink: {
    id: 'pink',
    name: 'Rose Pink',
    accent: '#f28b82',
    bg: '#5c383b',
    hoverBg: '#663f42',
  },
  graphite: {
    id: 'graphite',
    name: 'Graphite',
    accent: '#b0b5bd',
    bg: '#34363b',
    hoverBg: '#3d4046',
  },
};

export const DEFAULT_STICKY_CATEGORIES = ['Tips', 'Specs', 'Ideas', 'Research'];

export const DEFAULT_NOTE_PLACEHOLDER = 'Tap to edit this sticky note...';

export function getFormattedStickyDate(date = new Date()): string {
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${mm}/${dd}/${yyyy}`;
}

export const DEFAULT_STICKY_NOTES: StickyNoteItem[] = [];
