// The same icons as on the site, drawn for it.
import Svg, { Circle, G, Path } from 'react-native-svg';

const FILL: Record<string, string> = {
  home: 'M12.700 2.800a1.100 1.100 0 00-1.400 0L3.400 9.500A1.200 1.200 0 003 10.400V19.500A1.500 1.500 0 004.500 21H9v-5.500a1 1 0 011-1h4a1 1 0 011 1V21h4.500a1.500 1.500 0 001.500-1.500v-9.100a1.200 1.200 0 00-.4-.9z',
  vote: 'M12.400 1.800c.6 4.300 6.100 6.300 6.100 12.300a6.500 6.500 0 01-13 0c0-3.100 1.500-5 2.700-6.500.4 1.600.9 2.600 1.900 3.200-.4-3.300.4-6.500 2.300-9z',
  talk: 'M12 3c5.300 0 9.300 3.400 9.300 7.800s-4 7.800-9.300 7.800c-1 0-1.900-.1-2.800-.3l-4 2.300a.6.600 0 01-.9-.7l.9-3.500C3.600 15 2.700 13 2.700 10.800 2.700 6.400 6.700 3 12 3z',
};
export function Icon({ name, color, size = 24 }: { name: string; color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'search' ? (
        <G stroke={color} strokeWidth={2.6} strokeLinecap="round" fill="none"><Circle cx={10.5} cy={10.5} r={6.5} /><Path d="M15.500 15.500L20.500 20.500" /></G>
      ) : name === 'me' ? (
        <G fill={color}><Circle cx={12} cy={7.8} r={4.6} /><Path d="M3.500 20.200C3.500 16.300 7 14 12 14s8.500 2.300 8.500 6.200a.9.900 0 01-.9.900H4.400a.9.900 0 01-.9-.9z" /></G>
      ) : (
        <Path d={FILL[name] ?? FILL.home} fill={color} />
      )}
    </Svg>
  );
}
const ARM = 'M32 32V8M32 18l-6.500-5.600M32 18l6.500-5.600';
export function Flake({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <G stroke={color} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" fill="none">
        {[0, 60, 120, 180, 240, 300].map(a => <Path key={a} d={ARM} transform={`rotate(${a} 32 32)`} />)}
      </G>
    </Svg>
  );
}
