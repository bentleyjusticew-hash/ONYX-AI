# ONYX Script AI — Android starter

This is the first native Android app scaffold for ONYX Script AI.

## Build
Open this repository in Android Studio (Giraffe or newer), allow Gradle sync, then Build > Build Bundle(s) / APK(s) > Build APK(s).

## Current state
- Native Kotlin + Jetpack Compose UI
- Offline template-based Lua builder
- Local script saving and editing
- No network permission or API key

## Important model note
This starter does **not** yet contain a trained on-device language model. The generator currently uses deterministic templates and clearly labels unsupported prompts. A genuine offline AI requires licensed model weights, an on-device inference runtime, and a model download/bundling decision. No pretrained weights are secretly included.
