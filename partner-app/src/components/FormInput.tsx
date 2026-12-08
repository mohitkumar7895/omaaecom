import React, { useState } from "react";
import { View, Text, TextInput, StyleSheet, TextInputProps } from "react-native";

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
        placeholderTextColor="#94A3B8"
        selectionColor="#4F46E5"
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
    color: "#1E293B",
    marginBottom: 6,
    letterSpacing: 0.2,
  },
  req: { color: "#E11D48" },
  input: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1.5,
    borderColor: "#CBD5E1",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontWeight: "500",
    color: "#0F172A",
    minHeight: 48,
  },
  multiline: {
    minHeight: 84,
    textAlignVertical: "top",
    paddingTop: 12,
  },
  inputFocused: {
    borderColor: "#4F46E5",
    backgroundColor: "#FFFFFF",
  },
  inputError: {
    borderColor: "#E11D48",
    backgroundColor: "#FFF1F2",
  },
  helperText: { fontSize: 11, color: "#64748B", marginTop: 4 },
  errorText: { fontSize: 11, color: "#E11D48", fontWeight: "600", marginTop: 4 },
});
