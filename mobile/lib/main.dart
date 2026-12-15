import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:share_plus/share_plus.dart';

void main() => runApp(const SewApp());

const dimensions = {
  'body_chest': ('Body chest circumference', 'Around the fullest chest', 92.0),
  'flat_chest': ('Shirt chest width', 'Across the shirt at the underarms', 50.0),
  'flat_hem': ('Shirt hem width', 'Across the flat bottom edge', 50.0),
  'shirt_length': ('Shirt length', 'High shoulder to finished hem', 64.0),
  'shoulder_span': ('Shoulder span', 'Across back shoulder seams', 41.0),
  'sleeve_length': ('Sleeve length', 'Shoulder seam to cuff', 19.0),
  'flat_sleeve_opening': ('Sleeve opening width', 'Across one flattened cuff', 16.0),
  'finished_band_width': ('Neckband width', 'Attachment seam to folded edge', 1.5),
};

class SewApp extends StatelessWidget {
  const SewApp({super.key});

  @override
  Widget build(BuildContext context) => MaterialApp(
    title: 'Sew',
    debugShowCheckedModeBanner: false,
    theme: ThemeData(
      colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xff164f59)),
      scaffoldBackgroundColor: const Color(0xffedf4f6),
      inputDecorationTheme: const InputDecorationTheme(
        border: OutlineInputBorder(), filled: true, fillColor: Colors.white,
      ),
      useMaterial3: true,
    ),
    home: const ShirtPage(),
  );
}

class ShirtPage extends StatefulWidget {
  const ShirtPage({super.key});
  @override
  State<ShirtPage> createState() => _ShirtPageState();
}

class _ShirtPageState extends State<ShirtPage> {
  final server = TextEditingController(
    text: const String.fromEnvironment('API_BASE_URL', defaultValue: 'http://10.0.2.2:8000'),
  );
  final description = TextEditingController();
  final sizes = {for (final name in dimensions.keys) name: TextEditingController()};
  final examples = <String>{};
  String garment = 't_shirt';
  String neckline = 'crew';
  String sleeve = 'short_set_in';
  String format = 'pdf';
  String status = '';
  bool reviewed = false;
  bool busy = false;
  bool descriptionApplied = true;
  Uint8List? result;
  String? resultFormat;

  @override
  void dispose() {
    server.dispose();
    description.dispose();
    for (final controller in sizes.values) { controller.dispose(); }
    super.dispose();
  }

  void changed() {
    setState(() { reviewed = false; result = null; });
  }

  Future<Uint8List> post(String path, Map<String, dynamic> body) async {
    final base = Uri.tryParse(server.text.trim());
    if (base == null || !['http', 'https'].contains(base.scheme) || base.host.isEmpty ||
        base.hasQuery || base.hasFragment || base.userInfo.isNotEmpty) {
      throw const FormatException('Enter a server address such as http://192.168.1.20:8000');
    }
    final client = HttpClient()..connectionTimeout = const Duration(seconds: 10);
    try {
      final uri = Uri.parse('${server.text.trim().replaceAll(RegExp(r"/+$"), "")}$path');
      final request = await client.postUrl(uri);
      request.headers.contentType = ContentType.json;
      request.write(jsonEncode(body));
      final response = await request.close().timeout(const Duration(seconds: 45));
      final bytes = await response.fold<BytesBuilder>(BytesBuilder(), (builder, chunk) => builder..add(chunk))
          .timeout(const Duration(seconds: 45));
      final data = bytes.takeBytes();
      if (response.statusCode >= 400) {
        final decoded = jsonDecode(utf8.decode(data)) as Map<String, dynamic>;
        final detail = decoded['detail'];
        if (detail is List) {
          throw FormatException(detail.map((item) => '${item['loc'].join('.')}: ${item['msg']}').join('\n'));
        }
        throw FormatException(detail?.toString() ?? 'Server request failed.');
      }
      return data;
    } finally { client.close(force: true); }
  }

  Future<void> run(Future<void> Function() action) async {
    setState(() { busy = true; status = 'Working…'; });
    try { await action(); }
    on SocketException { if (mounted) setState(() => status = 'Cannot reach the server. Check its address, Wi-Fi connection, and that the Python app is running.'); }
    on TimeoutException { if (mounted) setState(() => status = 'Server timed out. Check the connection and try again.'); }
    on FormatException catch (error) { if (mounted) setState(() => status = error.message); }
    catch (_) { if (mounted) setState(() => status = 'The operation failed. Check the server and try again.'); }
    finally { if (mounted) setState(() => busy = false); }
  }

  Future<void> applyDescription() async {
    if (description.text.trim().isEmpty) throw const FormatException('Describe your shirt first.');
    final data = jsonDecode(utf8.decode(await post('/describe', {'description': description.text}))) as Map<String, dynamic>;
    if (!mounted) return;
    setState(() {
      final attributes = data['attributes'] as Map<String, dynamic>;
      garment = attributes['garment']; neckline = attributes['neckline']; sleeve = attributes['sleeve'];
      for (final entry in (data['measurements'] as Map<String, dynamic>).entries) {
        sizes[entry.key]!.text = entry.value.toString(); examples.remove(entry.key);
      }
      reviewed = false; result = null; descriptionApplied = true;
      status = data['supported'] == true ? data['message'] : 'This style is unsupported. Select a crew-neck T-shirt with short set-in sleeves to use the current draft.';
    });
  }

  void fillExamples() {
    setState(() {
      for (final entry in sizes.entries) {
        if (entry.value.text.trim().isEmpty) {
          entry.value.text = dimensions[entry.key]!.$3.toString(); examples.add(entry.key);
        }
      }
      reviewed = false; result = null;
      status = 'Blank sizes filled with fictional examples. Replace them for your own fit.';
    });
  }

  Future<void> generate() async {
    if (!descriptionApplied) throw const FormatException('Apply your edited description first.');
    if (!reviewed) throw const FormatException('Confirm your measurements, style, and fabric first.');
    final measurements = <String, dynamic>{'unit': 'cm'};
    for (final entry in sizes.entries) {
      final value = double.tryParse(entry.value.text.trim().replaceAll(',', '.'));
      if (value == null || !value.isFinite || value <= 0) {
        throw FormatException('Enter a positive value for ${dimensions[entry.key]!.$1}.');
      }
      measurements[entry.key] = value;
    }
    final data = await post('/pattern?format=$format', {
      'measurements': measurements,
      'attributes': {'garment': garment, 'neckline': neckline, 'sleeve': sleeve},
      'reviewed': true, 'fabric': 'cotton_jersey',
    });
    if (!mounted) return;
    setState(() { result = data; resultFormat = format; status = 'Pattern ready. Save or share it below. Print at 100% and check the calibration square.'; });
  }

  Future<void> share() async {
    final box = context.findRenderObject() as RenderBox?;
    final outcome = await SharePlus.instance.share(ShareParams(
      files: [XFile.fromData(result!, mimeType: resultFormat == 'pdf' ? 'application/pdf' : 'image/svg+xml')],
      fileNameOverrides: ['shirt.$resultFormat'],
      sharePositionOrigin: box == null ? null : box.localToGlobal(Offset.zero) & box.size,
    ));
    if (!mounted) return;
    setState(() => status = outcome.status == ShareResultStatus.dismissed
        ? 'Sharing closed. Your pattern is still ready.' : 'Pattern handed to the share menu.');
  }

  Widget section(String title, List<Widget> children) => Card(
    margin: const EdgeInsets.only(bottom: 20),
    child: Padding(padding: const EdgeInsets.all(20), child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [Text(title, style: Theme.of(context).textTheme.titleLarge), const SizedBox(height: 16), ...children],
    )),
  );

  Widget choice(String label, String value, Map<String, String> options, void Function(String) update) => Padding(
    padding: const EdgeInsets.only(bottom: 14),
    child: DropdownButtonFormField<String>(
      key: ValueKey('$label-$value'), initialValue: value, isExpanded: true,
      decoration: InputDecoration(labelText: label),
      items: options.entries.map((item) => DropdownMenuItem(value: item.key, child: Text(item.value))).toList(),
      onChanged: (selected) { if (selected != null) { update(selected); changed(); } },
    ),
  );

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Sew · T-shirt studio')),
    body: SafeArea(child: Center(child: ConstrainedBox(
      constraints: const BoxConstraints(maxWidth: 720),
      child: ListView(padding: const EdgeInsets.all(16), children: [
        const Text('Describe it. Size it. Make it.', style: TextStyle(fontSize: 28, fontWeight: FontWeight.w700)),
        const SizedBox(height: 8),
        const Text('Create a crew-neck T-shirt pattern using the Python server. No AI key needed.'),
        const SizedBox(height: 20),
        AbsorbPointer(absorbing: busy, child: Column(children: [
          section('Connect to your computer', [
            TextField(controller: server, keyboardType: TextInputType.url, onChanged: (_) => changed(),
              decoration: const InputDecoration(labelText: 'Server address', helperText: 'Phone and computer should use the same Wi-Fi.')),
          ]),
          section('Your shirt', [
            TextField(controller: description, maxLines: 4, maxLength: 2000,
              decoration: const InputDecoration(labelText: 'Describe your shirt', hintText: 'A simple T-shirt, shirt length 64 cm and sleeve length 19 cm'),
              onChanged: (_) { descriptionApplied = description.text.trim().isEmpty; changed(); }),
            FilledButton.tonal(onPressed: () => run(applyDescription), child: const Text('Apply description')),
            const SizedBox(height: 16),
            choice('Garment', garment, {'t_shirt':'T-shirt','other':'Other','unclear':'Unclear'}, (v) => garment = v),
            choice('Neckline', neckline, {'crew':'Crew neck','v_neck':'V-neck','other':'Other','unclear':'Unclear'}, (v) => neckline = v),
            choice('Sleeves', sleeve, {'short_set_in':'Short set-in sleeves','other':'Other','unclear':'Unclear'}, (v) => sleeve = v),
          ]),
          section('Measurements in centimeters', [
            for (final entry in dimensions.entries) Padding(
              padding: const EdgeInsets.only(bottom: 18),
              child: TextField(controller: sizes[entry.key], keyboardType: const TextInputType.numberWithOptions(decimal: true),
                decoration: InputDecoration(labelText: entry.value.$1, suffixText: 'cm',
                  helperText: examples.contains(entry.key) ? 'Example size — replace for your fit' : entry.value.$2,
                  helperMaxLines: 2),
                onChanged: (_) { examples.remove(entry.key); changed(); }),
            ),
            OutlinedButton(onPressed: fillExamples, child: const Text('Fill blanks with example sizes')),
            const Text('Example sizes are fictional. Actual fit needs your measurements and a sewn sample.'),
          ]),
          section('Generate your pattern', [
            CheckboxListTile(contentPadding: EdgeInsets.zero, value: reviewed,
              title: const Text('I reviewed all sizes and style, and I am using cotton jersey.'),
              onChanged: (v) => setState(() => reviewed = v ?? false)),
            choice('File format', format, {'pdf':'A4 tiled PDF','svg':'Full-scale SVG'}, (v) => format = v),
            FilledButton(onPressed: () => run(generate), child: const Text('Generate pattern')),
            if (result != null) OutlinedButton.icon(onPressed: () => run(share), icon: const Icon(Icons.ios_share), label: const Text('Save or share pattern')),
          ]),
        ])),
        if (busy) const LinearProgressIndicator(),
        Semantics(liveRegion: true, child: Padding(padding: const EdgeInsets.symmetric(vertical: 16), child: Text(status))),
      ]),
    ))),
  );
}
