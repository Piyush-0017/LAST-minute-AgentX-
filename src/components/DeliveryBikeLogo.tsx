import React from 'react';

interface DeliveryBikeLogoProps {
  size?: number;
  color?: string;
  accentColor?: string;
}

export const DeliveryBikeLogo: React.FC<DeliveryBikeLogoProps> = ({
  size = 26,
  color = '#FDE047',
  accentColor = '#FFFFFF',
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Speed lines */}
      <path
        d="M1 10H6M2 14H5"
        stroke={accentColor}
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.85"
      />
      {/* Cargo Delivery Box */}
      <rect
        x="6"
        y="5"
        width="10"
        height="8"
        rx="2"
        fill={color}
        stroke={accentColor}
        strokeWidth="1.4"
      />
      {/* Frame & Handlebar */}
      <path
        d="M10 18L16 11H22L26 18M21 7H25L27 11"
        stroke={accentColor}
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Rear Wheel */}
      <circle cx="10" cy="20" r="4.5" stroke={color} strokeWidth="2.3" />
      <circle cx="10" cy="20" r="1.3" fill={accentColor} />
      {/* Front Wheel */}
      <circle cx="27" cy="20" r="4.5" stroke={color} strokeWidth="2.3" />
      <circle cx="27" cy="20" r="1.3" fill={accentColor} />
    </svg>
  );
};
