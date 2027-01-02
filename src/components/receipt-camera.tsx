import { CameraView } from 'expo-camera';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { IconButton } from '@/components/icon-button';
import { Radius, Spacing } from '@/constants/theme';
import { strings } from '@/i18n';

type ReceiptCameraProps = {
  /** Runs many times a second while a QR code is in view. */
  onRead: (code: string) => void;
  /** Runs when the user wants to take a picture, because the code cannot be read live. */
  onPicture: (camera: CameraView) => void;
  /** The app is taking a picture or reading it. */
  isReading: boolean;
  /** Runs when the camera cannot start. */
  onError: () => void;
};

/** The picture of the camera with a frame for the QR code. Remove it to turn the camera off. */
export function ReceiptCamera({ onRead, onPicture, isReading, onError }: ReceiptCameraProps) {
  const camera = useRef<CameraView>(null);
  /** Before that a picture would never be taken. */
  const [isReady, setIsReady] = useState(false);
  const [isLightOn, setIsLightOn] = useState(false);

  return (
    <View style={styles.container}>
      <View style={styles.picture}>
        <CameraView
          ref={camera}
          style={StyleSheet.absoluteFill}
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={({ data }) => onRead(data)}
          onCameraReady={() => setIsReady(true)}
          onMountError={onError}
          enableTorch={isLightOn}
        />
        <View style={styles.frame} />
      </View>
      <View style={styles.buttons}>
        <View style={styles.main}>
          <Button
            label={isReading ? strings.scan.reading : strings.scan.takePicture}
            disabled={!isReady || isReading}
            onPress={() => camera.current && onPicture(camera.current)}
          />
        </View>
        <IconButton
          icon={
            isLightOn
              ? { android: 'flashlight_off', web: 'flashlight_off' }
              : { android: 'flashlight_on', web: 'flashlight_on' }
          }
          label={isLightOn ? strings.scan.lightOff : strings.scan.lightOn}
          isOutlined
          onPress={() => setIsLightOn(!isLightOn)}
        />
      </View>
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
  buttons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.small,
  },
  main: {
    flex: 1,
  },
});
