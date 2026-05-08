// components/common/Card.tsx

import React from 'react';
import { TouchableOpacity, View, ViewProps } from 'react-native';

interface CardProps extends ViewProps {
  children: React.ReactNode;
  onPress?: () => void;
  className?: string;
}

export const Card: React.FC<CardProps> = ({
  children,
  onPress,
  className = '',
  ...props
}) => {
  const Component = (onPress ? TouchableOpacity : View) as React.ElementType;

  return (
    <Component
      onPress={onPress}
      className={`bg-white rounded-lg p-4 mb-3 shadow-sm border border-gray-100 ${className}`}
      {...props}
    >
      {children}
    </Component>
  );
};