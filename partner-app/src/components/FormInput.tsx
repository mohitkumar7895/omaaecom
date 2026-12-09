import React, { useState } from "react";
import { View, Text, TextInput, StyleSheet, TextInputProps } from "react-native";
import { OMAA_THEME } from "../theme";

interface FormInputProps extends TextInputProps {
  label: string;
  required?: boolean;
  helperText?: string;
  errorText?: string | null;
}

export default function FormInput({
  label,
  required,
  helperText,
  errorText,
  style,
  multiline,
  ...rest
}: FormInputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>
        {label}
        {required ? <Text style={styles.req}> *</Text> : null}
      </Text>
      <TextInput
        {...rest}
        multiline={multiline}
        placeholderTextColor={OMAA_THEME.textMuted}
        selectionColor={OMAA_THEME.brandBlue}
        onFocus={(e) => {
          setFocused(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          rest.onBlur?.(e);
        }}
        style={[
          styles.input,
          multiline && styles.multiline,
          focused && styles.inputFocused,
          Boolean(errorText) && styles.inputError,
          style,
        ]}
      />
      {errorText ? (
        <Text style={styles.errorText}>{errorText}</Text>
      ) : helperText ? (
        <Text style={styles.helperText}>{helperText}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 14 },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: OMAA_THEME.textPrimary,
    marginBottom: 6,
    letterSpacing: 0.2,
  },
  req: { color: OMAA_THEME.rose },
  input: {
    backgroundColor: OMAA_THEME.canvas,
    borderWidth: 1.5,
    borderColor: OMAA_THEME.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontWeight: "500",
    color: OMAA_THEME.textPrimary,
    minHeight: 48,
  },
  multiline: {
    minHeight: 84,
    textAlignVertical: "top",
    paddingTop: 12,
  },
  inputFocused: {
    borderColor: OMAA_THEME.brandBlue,
    backgroundColor: OMAA_THEME.white,
  },
  inputError: {
    borderColor: OMAA_THEME.rose,
    backgroundColor: OMAA_THEME.roseBg,
  },
  helperText: { fontSize: 11, color: OMAA_THEME.textSecondary, marginTop: 4 },
  errorText: { fontSize: 11, color: OMAA_THEME.rose, fontWeight: "600", marginTop: 4 },
});
