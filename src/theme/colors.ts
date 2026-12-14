export const colors = {
  dark:false, primary: '#6B21A8',
  pressed:'#581C87', light:'#9333EA', soft:'#F3E8FF', subtle:'#FAF5FF', muted:'#686574',
  surfacePressed:'#F0EDF5', successSoft:'#DCFCE7', warningSoft:'#FEF3C7', errorSoft:'#FEE2E2',
  accent: '#6B21A8',
  text: '#191724',
  secondary: '#555365',
  background: '#FFFFFF',
  surface: '#F7F7FA',
  divider: '#E5E7EB',
  outline: '#797583',
  confirmed: '#166534',
  pending: '#854D0E',
  error: '#B42318',
} as const;

export const layout = {margin: 20, radius: 12, target: 48, action: 56} as const;

export const darkColors={
  dark:true,primary:'#D8B4FE',pressed:'#C084FC',light:'#C084FC',soft:'#422759',
  subtle:'#281D36',muted:'#C1B6CE',surfacePressed:'#382B48',
  successSoft:'#10382A',warningSoft:'#412C10',errorSoft:'#481B25',
  accent:'#D8B4FE',text:'#FAF7FF',secondary:'#D1C9DC',background:'#15111E',
  surface:'#251F30',divider:'#473D56',outline:'#A99CB9',
  confirmed:'#86EFAC',pending:'#FCD58B',error:'#FDA4AF',
} as const;
export type Palette=typeof colors|typeof darkColors;
