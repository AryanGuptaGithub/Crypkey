// components/common/Input.tsx

import React from 'react';
import { Text, TextInput, TextInputProps, View } from 'react-native';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  containerClassName?: string;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  containerClassName = '',
  className = '',
  ...props
}) => {
  return (
    <View className={`mb-4 ${containerClassName}`}>
      {label && <Text className="text-gray-700 mb-2 font-medium">{label}</Text>}
      <TextInput
        {...props}
        className={`border ${error ? 'border-red-500' : 'border-gray-300'} rounded-lg px-4 py-3 bg-white ${className}`}
      />
      {error && <Text className="text-red-500 text-sm mt-1">{error}</Text>}
    </View>
  );
};