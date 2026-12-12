import Svg, { Path } from "react-native-svg";

/**
 * The Figma "library-linear" icon (custom, not in Solar). Same props as a Solar icon
 * so it can be used anywhere they are. Paths copied from the Figma export.
 */
export function BooksIcon({ size = 24, color = "#1d1d1b" }: { size?: number; color?: string }) {
  const stroke = { stroke: color, strokeWidth: 1.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

  return (
    <Svg width={size} height={size} viewBox="-2.36 -3.74 24 24" fill="none">
      <Path
        {...stroke}
        d="M1.85 0.75H3.775C4.38251 0.75 4.875 1.24249 4.875 1.85V14.3167C4.875 14.9242 4.38251 15.4167 3.775 15.4167H1.85C1.24249 15.4167 0.75 14.9242 0.75 14.3167V1.85C0.75 1.24249 1.24249 0.75 1.85 0.75Z"
      />
      <Path
        {...stroke}
        d="M7.35 2.58333H9.275C9.88251 2.58333 10.375 3.07582 10.375 3.68333V14.3167C10.375 14.9242 9.88251 15.4167 9.275 15.4167H7.35C6.74249 15.4167 6.25 14.9242 6.25 14.3167V3.68333C6.25 3.07582 6.74249 2.58333 7.35 2.58333Z"
      />
      <Path
        {...stroke}
        d="M11.8417 3.86667L14.5917 3.13333C15.1417 2.98667 15.6917 3.31667 15.8292 3.86667L18.4875 13.7667C18.6342 14.3167 18.3042 14.8667 17.7542 15.0042L15.0042 15.7375C14.4542 15.8842 13.9042 15.5542 13.7667 15.0042L11.1083 5.10417C10.9617 4.55417 11.2917 4.00417 11.8417 3.86667Z"
      />
      <Path {...stroke} d="M0.75 11.75H4.875M6.25 11.75H10.375" />
    </Svg>
  );
}
