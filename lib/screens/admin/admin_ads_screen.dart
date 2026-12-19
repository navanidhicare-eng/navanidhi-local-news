import 'dart:typed_data';

import 'package:material_ui/material_ui.dart';
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';

import '../../core/constants/app_constants.dart';
import '../../models/ad_model.dart';
import '../../providers/ads_provider.dart';
import '../../providers/auth_provider.dart';
import '../../providers/location_provider.dart';

class AdminAdsScreen extends StatefulWidget {
  const AdminAdsScreen({super.key});

  @override
  State<AdminAdsScreen> createState() => _AdminAdsScreenState();
}

class _AdminAdsScreenState extends State<AdminAdsScreen> {
  final _formKey = GlobalKey<FormState>();
  final _titleController = TextEditingController();
  final _clickUrlController = TextEditingController();

  Uint8List? _bannerBytes;
  String _targetMandal = AppConstants.allMandals;
  bool _isActive = true;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      if (context.read<AppAuthProvider>().isAdmin) {
        context.read<AdsProvider>().subscribeAdminAds();
      }
    });
  }

  @override
  void dispose() {
    _titleController.dispose();
    _clickUrlController.dispose();
    super.dispose();
  }

  Future<void> _pickBanner() async {
    final picked = await ImagePicker().pickImage(
      source: ImageSource.gallery,
      imageQuality: 85,
    );
    if (picked != null) {
      final bytes = await picked.readAsBytes();
      setState(() => _bannerBytes = bytes);
    }
  }

  Future<void> _submitAd() async {
    if (_bannerBytes == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('దయచేసి బ్యానర్ ఇమేజ్ ఎంచుకోండి')),
      );
      return;
    }
    if (!_formKey.currentState!.validate()) return;

    final adsProvider = context.read<AdsProvider>();
    final ok = await adsProvider.createAd(
      bannerImageBytes: _bannerBytes!,
      title: _titleController.text,
      clickUrl: _clickUrlController.text,
      targetMandal: _targetMandal,
      isActive: _isActive,
    );

    if (!mounted) return;
    if (ok) {
      _titleController.clear();
      _clickUrlController.clear();
      setState(() {
        _bannerBytes = null;
        _targetMandal = AppConstants.allMandals;
        _isActive = true;
      });
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('ప్రకటన విజయవంతంగా జోడించబడింది')),
      );
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(adsProvider.errorMessage ?? 'లోపం జరిగింది')),
      );
    }
  }

  Future<void> _confirmDelete(AdModel ad) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete Ad'),
        content: Text(
          'Are you sure you want to delete "${ad.title.isEmpty ? ad.adId : ad.title}"?',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(false),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.of(ctx).pop(true),
            style: TextButton.styleFrom(foregroundColor: Colors.red),
            child: const Text('Delete'),
          ),
        ],
      ),
    );
    if (confirmed == true && mounted) {
      await context.read<AdsProvider>().deleteAd(ad.adId);
    }
  }

  @override
  Widget build(BuildContext context) {
    final isAdmin = context.watch<AppAuthProvider>().isAdmin;
    if (!isAdmin) {
      return Scaffold(
        appBar: AppBar(title: const Text('Manage Ads')),
        body: const Center(
          child: Text('Access Denied: Admin privileges required.'),
        ),
      );
    }

    final adsProvider = context.watch<AdsProvider>();
    final locationProvider = context.watch<LocationProvider>();
    final mandalOptions = [AppConstants.allMandals, ...locationProvider.mandals];

    return Scaffold(
      appBar: AppBar(
        title: const Text('Admin Ads Management'),
        backgroundColor: Colors.red.shade700,
        foregroundColor: Colors.white,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Card(
              elevation: 2,
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
              ),
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Form(
                  key: _formKey,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const Text(
                        'Add New Advertisement',
                        style: TextStyle(
                          fontSize: 17,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(height: 12),
                      InkWell(
                        onTap: _pickBanner,
                        borderRadius: BorderRadius.circular(10),
                        child: Container(
                          height: 140,
                          decoration: BoxDecoration(
                            color: Colors.grey.shade100,
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(color: Colors.grey.shade400),
                          ),
                          clipBehavior: Clip.antiAlias,
                          child: _bannerBytes != null
                              ? Image.memory(_bannerBytes!, fit: BoxFit.cover)
                              : const Column(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: [
                                    Icon(Icons.add_photo_alternate, size: 40),
                                    SizedBox(height: 6),
                                    Text('Tap to Upload Banner Image'),
                                  ],
                                ),
                        ),
                      ),
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _titleController,
                        decoration: const InputDecoration(
                          labelText: 'Title / Business Name (Optional)',
                          border: OutlineInputBorder(),
                        ),
                      ),
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _clickUrlController,
                        keyboardType: TextInputType.url,
                        decoration: const InputDecoration(
                          labelText: 'Click Action Link (WhatsApp / tel: / https://)',
                          hintText: 'https://wa.me/919876543210 or tel:+91...',
                          border: OutlineInputBorder(),
                        ),
                        validator: (val) {
                          if (val == null || val.trim().isEmpty) {
                            return 'Click link is required';
                          }
                          final uri = Uri.tryParse(val.trim());
                          if (uri == null || !uri.hasScheme) {
                            return 'Enter a valid URL with scheme (https://, tel:, etc.)';
                          }
                          return null;
                        },
                      ),
                      const SizedBox(height: 12),
                      DropdownButtonFormField<String>(
                        initialValue: _targetMandal,
                        decoration: const InputDecoration(
                          labelText: 'Target Mandal',
                          border: OutlineInputBorder(),
                        ),
                        items: mandalOptions
                            .map(
                              (m) => DropdownMenuItem(
                                value: m,
                                child: Text(
                                  m == AppConstants.allMandals ? 'All Mandals' : m,
                                ),
                              ),
                            )
                            .toList(),
                        onChanged: (val) {
                          if (val != null) setState(() => _targetMandal = val);
                        },
                      ),
                      const SizedBox(height: 8),
                      SwitchListTile(
                        contentPadding: EdgeInsets.zero,
                        title: const Text('Active (ప్రస్తుతం చూపించు)'),
                        value: _isActive,
                        onChanged: (val) => setState(() => _isActive = val),
                      ),
                      const SizedBox(height: 8),
                      ElevatedButton.icon(
                        onPressed: adsProvider.isSubmitting ? null : _submitAd,
                        icon: adsProvider.isSubmitting
                            ? const SizedBox(
                                width: 18,
                                height: 18,
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                  color: Colors.white,
                                ),
                              )
                            : const Icon(Icons.cloud_upload),
                        label: const Text('Publish Ad'),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: Colors.red.shade700,
                          foregroundColor: Colors.white,
                          padding: const EdgeInsets.symmetric(vertical: 14),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
            const SizedBox(height: 20),
            Text(
              'Existing Ads (${adsProvider.allAds.length})',
              style: const TextStyle(fontSize: 17, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 8),
            if (adsProvider.allAds.isEmpty)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 24),
                child: Center(child: Text('No ads uploaded yet.')),
              )
            else
              ListView.builder(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                itemCount: adsProvider.allAds.length,
                itemBuilder: (context, index) {
                  final ad = adsProvider.allAds[index];
                  return Card(
                    margin: const EdgeInsets.only(bottom: 10),
                    child: ListTile(
                      leading: ClipRRect(
                        borderRadius: BorderRadius.circular(6),
                        child: ad.imageUrl.isEmpty
                            ? Container(
                                width: 64,
                                height: 48,
                                color: Colors.amber.shade100,
                                child: const Icon(Icons.campaign, color: Colors.red),
                              )
                            : Image.network(
                                ad.imageUrl,
                                width: 64,
                                height: 48,
                                fit: BoxFit.cover,
                                errorBuilder: (_, _, _) =>
                                    const Icon(Icons.image, size: 40),
                              ),
                      ),
                      title: Text(
                        ad.title.isEmpty ? 'Untitled Ad' : ad.title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                      subtitle: Text(
                        'Mandal: ${ad.targetMandal}\n${ad.clickUrl}',
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontSize: 12),
                      ),
                      isThreeLine: true,
                      trailing: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Switch(
                            value: ad.isActive,
                            onChanged: (val) =>
                                adsProvider.toggleAdStatus(ad.adId, val),
                          ),
                          IconButton(
                            icon: const Icon(Icons.delete, color: Colors.red),
                            onPressed: () => _confirmDelete(ad),
                          ),
                        ],
                      ),
                    ),
                  );
                },
              ),
          ],
        ),
      ),
    );
  }
}
