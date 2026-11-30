import { Camera } from 'expo-camera';
import { getForegroundPermissionsAsync } from 'expo-location';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

export type PermissionStatus = 'granted' | 'denied' | 'undetermined';

export type PermissionStatuses = {
  camera: PermissionStatus;
  location: PermissionStatus;
};

export function usePermissionStatuses(): PermissionStatuses {
  const [statuses, setStatuses] = useState<PermissionStatuses>({
    camera: 'undetermined',
    location: 'undetermined',
  });

  useFocusEffect(
    useCallback(() => {
      void Promise.all([Camera.getCameraPermissionsAsync(), getForegroundPermissionsAsync()]).then(
        ([camera, location]) => setStatuses({ camera: camera.status, location: location.status }),
      );
    }, []),
  );

  return statuses;
}
