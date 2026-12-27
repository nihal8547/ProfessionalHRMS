export const LIGHT = {
  ink: '#12302F', mut: '#4C6362', line: '#D8E2E0', ground: '#EFF4F3', card: '#FFFFFF', field: '#FFFFFF', fieldLine: '#9DB5B2',
  pri: '#0E5558', onPri: '#FFFFFF', soft: '#DAECEA', onSoft: '#0B3B3F', neutral: '#E6ECEB', onNeutral: '#3B5150', bar: '#2B8A87',
  wait: '#FBEBC2', onWait: '#6B4700', bad: '#F8E2E9', onBad: '#96173F', leave: '#DCD9EF', onLeave: '#352C6B',
  deep: '#0B3B3F', deep2: '#1C5257', pale: '#CFE5E2', gold: '#F2B53A', white: '#FFFFFF', onGold: '#0B3B3F'
};
export type Colors = typeof LIGHT;
export const DARK: Colors = {
  ink: '#E8F1F0', mut: '#A3BAB8', line: '#24403F', ground: '#0A1B1C', card: '#122A2B', field: '#0E2223', fieldLine: '#4A6967',
  pri: '#7CC9C4', onPri: '#06292B', soft: '#1B4042', onSoft: '#CFE5E2', neutral: '#1C3435', onNeutral: '#BFD2D0', bar: '#3FA7A2',
  wait: '#453507', onWait: '#F7D98B', bad: '#4A1527', onBad: '#F6B3C6', leave: '#2E2852', onLeave: '#D3CDF5',
  deep: '#0B3B3F', deep2: '#1C5257', pale: '#CFE5E2', gold: '#F2B53A', white: '#FFFFFF', onGold: '#0B3B3F'
};
export const FONT = { 400: 'ReadexPro_400Regular', 500: 'ReadexPro_500Medium', 600: 'ReadexPro_600SemiBold' } as const;
