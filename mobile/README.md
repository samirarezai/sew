# Sew mobile

Flutter app for Android and iOS. It uses the existing Python server for local text interpretation and SVG/PDF generation. The description and example-size flow works without an AI API key.

## Start the Python server

From the repository root, run:

```sh
.venv/bin/python -m uvicorn api:app --host 0.0.0.0 --port 8000
```

Connect the phone and computer to the same trusted Wi-Fi. Enter the computer's local address in the app, for example `http://192.168.1.20:8000`. The server must remain running while applying descriptions or generating patterns. An Android emulator can use `http://10.0.2.2:8000`; an iOS simulator on the server's Mac can use `http://127.0.0.1:8000`.

## Run on a phone

Install Flutter and the platform tooling. Android needs the Android SDK and an authorized USB-debugging device or emulator. iOS needs macOS, Xcode, signing, and a connected device or simulator.

```sh
cd mobile
flutter pub get
flutter run --dart-define=API_BASE_URL=http://192.168.1.20:8000
```

You can also edit the server address inside the app. The initial address uses the Android emulator default. On iOS, allow the local-network prompt. Development Android builds allow local HTTP. Use HTTPS for a release server.

## Use the app

1. Describe a crew-neck T-shirt with short set-in sleeves. Named dimensions such as `shirt length 64 cm` and `sleeve length 19 cm` fill those fields when you tap Apply description.
2. Enter measurements or fill empty fields with fictional example sizes. Existing entries are preserved.
3. Review the style and sizes, then confirm cotton jersey.
4. Generate an A4 PDF or full-scale SVG. Save or share opens the phone's system share menu, where available apps and storage destinations appear.

The share button retains the generated file in memory until a form value changes or the app closes. Print PDFs at actual size and measure the calibration square. Fit still requires a sewn sample. This app is a client of the Python drafting engine, so a reachable backend is required.
