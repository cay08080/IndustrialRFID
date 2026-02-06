
import { Bundle, BundleStatus } from './types';

export const MOCK_BUNDLES: Bundle[] = [
  {
    id: 'FE-001',
    epc: '3034257BF400010101',
    weight: 1250.5,
    material: 'Steel Rebar 10mm',
    length: '12m',
    status: BundleStatus.YARD,
    lastSeen: new Date().toISOString(),
    location: { lat: -23.5505, lng: -46.6333, zone: 'A1' }
  },
  {
    id: 'FE-002',
    epc: '3034257BF400010102',
    weight: 1248.2,
    material: 'Steel Rebar 10mm',
    length: '12m',
    status: BundleStatus.YARD,
    lastSeen: new Date().toISOString(),
    location: { lat: -23.5506, lng: -46.6334, zone: 'A1' }
  },
  {
    id: 'FE-003',
    epc: '3034257BF400010103',
    weight: 1302.1,
    material: 'Steel Tube 50mm',
    length: '6m',
    status: BundleStatus.LOADING,
    lastSeen: new Date().toISOString(),
    location: { lat: -23.5507, lng: -46.6335, zone: 'Dock 4' }
  },
  {
    id: 'FE-004',
    epc: '3034257BF400010104',
    weight: 1190.0,
    material: 'Steel Beam H-150',
    length: '10m',
    status: BundleStatus.YARD,
    lastSeen: new Date().toISOString(),
    location: { lat: -23.5508, lng: -46.6336, zone: 'B2' }
  },
  {
    id: 'FE-005',
    epc: '3034257BF400010105',
    weight: 1210.5,
    material: 'Steel Beam H-150',
    length: '10m',
    status: BundleStatus.SHIPPED,
    lastSeen: new Date().toISOString()
  }
];

export const COLORS = {
  primary: '#FBBF24', // Amber-400
  secondary: '#3B82F6', // Blue-500
  success: '#10B981', // Emerald-500
  danger: '#EF4444', // Red-500
  bg: '#09090b',
  card: '#18181b',
};
