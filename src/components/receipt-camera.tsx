import { CameraView } from 'expo-camera';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Radius, Spacing } from '@/constants/theme';
import { strings } from '@/i18n';

type ReceiptCameraProps = {
  /** Runs many times a second while a QR code is in view. */
  onRead: (code: string) => void;
  /** Runs when the camera cannot start. */
  onError: () => void;
};

/** The picture of the camera with a frame for the QR code. Remove it to turn the camera off. */
export function ReceiptCamera({ onRead, onError }: ReceiptCameraProps) {
  const [isLightOn, setIsLightOn] = useState(false);

  return (
    <View style={styles.container}>
      <View style={styles.picture}>
        <CameraView
          style={StyleSheet.absoluteFill}
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={({ data }) => onRead(data)}
          onMountError={onError}
          enableTorch={isLightOn}
        />
        <View style={styles.frame} />
      </View>
      <Button
        label={isLightOn ? strings.scan.lightOff : strings.scan.lightOn}
        variant="secondary"
        onPress={() => setIsLightOn(!isLightOn)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: Spacing.medium,
  },
  picture: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.card,
    overflow: 'hidden',
    // Until the camera starts, and on both themes.
    backgroundColor: '#000000',
  },
  frame: {
    width: '60%',
    maxHeight: '80%',
    aspectRatio: 1,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    borderRadius: Radius.card,
    // Darkens everything around the frame, because white alone gets lost on a white receipt.
    boxShadow: '0 0 0 1000px rgba(0, 0, 0, 0.45)',
    pointerEvents: 'none',
  },
});
