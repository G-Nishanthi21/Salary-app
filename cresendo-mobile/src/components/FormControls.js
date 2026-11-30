import React from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import common, { colors } from '../styles/commonStyles';

export function Field({ label, style, ...inputProps }) {
  return (
    <View style={[common.inputGroup, style]}>
      {label ? <Text style={common.label}>{label}</Text> : null}
      <TextInput placeholderTextColor={colors.muted} style={common.input} {...inputProps} />
    </View>
  );
}

export function DateField({ label, value, onChangeText }) {
  return (
    <Field
      label={label}
      placeholder="YYYY-MM-DD"
      value={value}
      onChangeText={onChangeText}
      keyboardType="numbers-and-punctuation"
      maxLength={10}
    />
  );
}

// Tap-to-select list of options. `options` is an array of strings or { label, value }.
export function ChipSelect({ label, options, value, onChange }) {
  return (
    <View style={common.inputGroup}>
      {label ? <Text style={common.label}>{label}</Text> : null}
      <View style={common.chipRow}>
        {options.map((option) => {
          const optionValue = typeof option === 'string' ? option : option.value;
          const optionLabel = typeof option === 'string' ? option : option.label;
          const selected = optionValue === value;
          return (
            <TouchableOpacity
              key={optionValue}
              onPress={() => onChange(optionValue)}
              style={[common.chip, selected && common.chipSelected]}
              accessibilityRole="button"
              accessibilityState={{ selected }}
            >
              <Text style={[common.chipText, selected && common.chipTextSelected]}>{optionLabel}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

export function PrimaryButton({ title, onPress, loading }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={loading}
      style={[common.button, loading && common.buttonDisabled]}
    >
      {loading ? <ActivityIndicator color={colors.card} /> : <Text style={common.buttonText}>{title}</Text>}
    </TouchableOpacity>
  );
}

export function SmallButton({ title, onPress, danger, disabled }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      style={[common.smallButton, danger && common.dangerButton, disabled && common.buttonDisabled]}
    >
      <Text style={[common.smallButtonText, danger && common.dangerButtonText]}>{title}</Text>
    </TouchableOpacity>
  );
}
