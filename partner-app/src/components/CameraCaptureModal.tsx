import React, { useRef, useState } from "react";
import { Modal, View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";

interface CameraCaptureModalProps {
  visible: boolean;
  title: string;
  subtitle?: string;
  facing?: "front" | "back";
  onCapture: (base64DataUri: string) => void;
  onClose: () => void;
}

export default function CameraCaptureModal({
  visible,
  title,
  subtitle,
  facing = "back",
  onCapture,
  onClose,
}: CameraCaptureModalProps) {
  const [camPerm, requestCamPerm] = useCameraPermissions();
  const [capturing, setCapturing] = useState(false);
  const cameraRef = useRef<any>(null);

  const handleTakePhoto = async () => {
    if (capturing) return;
    setCapturing(true);
    try {
      if (!camPerm?.granted) {
        const res = await requestCamPerm();
        if (!res.granted) {
          Alert.alert("Camera Permission Required", "Please allow camera access to capture live photo.");
          setCapturing(false);
          return;
        }
      }
      if (cameraRef.current?.takePictureAsync) {
        const pic = await cameraRef.current.takePictureAsync({
          base64: true,
          quality: 0.35,
          exif: false,
        });
        if (pic?.base64) {
          const dataUri = `data:image/jpeg;base64,${pic.base64.slice(0, 75000)}`;
          onCapture(dataUri);
        } else {
          Alert.alert("Capture Error", "Could not read photo data. Please retry.");
        }
      }
    } catch (err: any) {
      Alert.alert("Camera Error", err?.message || "Failed to capture photo");
    } finally {
      setCapturing(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.root}>
        <View style={styles.topBar}>
          <Text style={styles.title}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
        </View>

        {!camPerm?.granted ? (
          <View style={styles.permBox}>
            <Text style={styles.permText}>Camera permission is required for live capture.</Text>
            <TouchableOpacity style={styles.captureBtn} onPress={requestCamPerm}>
              <Text style={styles.btnText}>Grant Camera Permission</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <CameraView ref={cameraRef} style={styles.camera} facing={facing} />
        )}

        <View style={styles.controls}>
          <TouchableOpacity style={styles.cancelBtn} onPress={onClose} disabled={capturing}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.captureBtn, capturing && { opacity: 0.6 }]}
            onPress={handleTakePhoto}
            disabled={capturing || !camPerm?.granted}
          >
            {capturing ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.btnText}>Capture Photo</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000000" },
  topBar: { paddingTop: 48, paddingBottom: 14, paddingHorizontal: 18, backgroundColor: "#0F172A" },
  title: { color: "#FFFFFF", fontSize: 17, fontWeight: "800" },
  subtitle: { color: "#94A3B8", fontSize: 12, marginTop: 4 },
  camera: { flex: 1 },
  permBox: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24, backgroundColor: "#0F172A" },
  permText: { color: "#E2E8F0", fontSize: 14, textAlign: "center", marginBottom: 16 },
  controls: {
    flexDirection: "row",
    gap: 12,
    padding: 18,
    paddingBottom: 30,
    backgroundColor: "#0F172A",
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: "#334155",
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: "center",
  },
  cancelText: { color: "#F1F5F9", fontWeight: "800", fontSize: 15 },
  captureBtn: {
    flex: 2,
    backgroundColor: "#10B981",
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: "center",
  },
  btnText: { color: "#FFFFFF", fontWeight: "800", fontSize: 15 },
});
