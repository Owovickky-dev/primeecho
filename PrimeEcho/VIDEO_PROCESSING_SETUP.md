# Video Processing Setup Guide

This document outlines the configuration for `react-native-video-processing` in the TradeWave app.

## ✅ Completed Configurations

### Android

1. **Permissions Added** (`android/app/src/main/AndroidManifest.xml`):
   - `READ_EXTERNAL_STORAGE`
   - `WRITE_EXTERNAL_STORAGE`
   - `READ_MEDIA_VIDEO` (for Android 13+)

2. **Build Configuration** (`android/app/build.gradle`):
   - Added NDK ABI filters for video processing support
   - Configured for all architectures: armeabi-v7a, x86, arm64-v8a, x86_64

3. **Autolinking**: 
   - React Native 0.83.0 uses autolinking, so no manual linking required
   - The library will be automatically linked during build

### iOS

1. **Permissions Added** (`ios/TradeWave/Info.plist`):
   - `NSPhotoLibraryUsageDescription` - For selecting videos
   - `NSPhotoLibraryAddUsageDescription` - For saving processed videos

2. **Podfile**:
   - Dependencies will be automatically installed via CocoaPods
   - Run `cd ios && pod install` after npm install

## 📋 Build Instructions

### Android

1. Clean the build:
   ```bash
   cd android
   ./gradlew clean
   cd ..
   ```

2. Rebuild the app:
   ```bash
   npm run android
   ```

### iOS

1. Install CocoaPods dependencies:
   ```bash
   cd ios
   pod install
   cd ..
   ```

2. Rebuild the app:
   ```bash
   npm run ios
   ```

## 🔧 Troubleshooting

### Android Issues

**Issue**: Build fails with NDK errors
- **Solution**: Ensure NDK version 27.0.12077973 is installed (configured in `android/build.gradle`)

**Issue**: Permission denied errors
- **Solution**: Ensure all permissions are added to `AndroidManifest.xml` and request runtime permissions in the app

### iOS Issues

**Issue**: Pod install fails
- **Solution**: 
  ```bash
   cd ios
   pod deintegrate
   pod install
   cd ..
   ```

**Issue**: Missing frameworks
- **Solution**: The following frameworks should be automatically linked:
  - AVFoundation
  - CoreMedia
  - CoreVideo
  - MobileCoreServices

## 📝 Usage

The video processing library is now configured and ready to use. Example usage:

```typescript
import { VideoProcessing } from 'react-native-video-processing';

// Trim video
const trimmedVideo = await VideoProcessing.trim({
  source: videoUri,
  startTime: 0,
  endTime: 60,
  quality: 'high',
});
```

## ⚠️ Notes

- Video processing requires significant device resources
- Large videos may take time to process
- Always handle errors gracefully in production code
- Test on both iOS and Android devices before release













