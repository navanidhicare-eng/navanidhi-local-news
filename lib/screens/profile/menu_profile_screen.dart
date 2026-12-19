import 'dart:typed_data';

import 'package:material_ui/material_ui.dart';
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';

import '../../core/constants/app_constants.dart';
import '../../providers/auth_provider.dart';
import '../admin/admin_ads_screen.dart';
import 'auth_screen.dart';

class MenuProfileScreen extends StatefulWidget {
  const MenuProfileScreen({super.key});

  @override
  State<MenuProfileScreen> createState() => _MenuProfileScreenState();
}

class _MenuProfileScreenState extends State<MenuProfileScreen> {
  final _nameController = TextEditingController();
  final _designationController = TextEditingController();
  final _phoneController = TextEditingController();
  String _selectedDistrict = AppConstants.districts.first;
  String _selectedMandal = AppConstants.mandals.first;
  Uint8List? _pickedPhotoBytes;
  bool _initialized = false;

  @override
  void dispose() {
    _nameController.dispose();
    _designationController.dispose();
    _phoneController.dispose();
    super.dispose();
  }

  void _syncControllers(AppAuthProvider auth) {
    final user = auth.userProfile;
    if (user == null || _initialized) return;
    _nameController.text = user.name;
    _designationController.text = user.designation;
    _phoneController.text = user.phone;
    if (AppConstants.districts.contains(user.district)) {
      _selectedDistrict = user.district;
    }
    if (AppConstants.mandals.contains(user.mandal)) {
      _selectedMandal = user.mandal;
    }
    _initialized = true;
  }

  Future<void> _pickProfilePhoto() async {
    final picked = await ImagePicker().pickImage(source: ImageSource.gallery);
    if (picked != null) {
      final bytes = await picked.readAsBytes();
      setState(() => _pickedPhotoBytes = bytes);
    }
  }

  Future<void> _saveProfile() async {
    final auth = context.read<AppAuthProvider>();
    final ok = await auth.updateProfile(
      name: _nameController.text,
      designation: _designationController.text,
      phone: _phoneController.text,
      district: _selectedDistrict,
      mandal: _selectedMandal,
      newPhotoBytes: _pickedPhotoBytes,
    );
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          ok
              ? 'ప్రొఫైల్ అప్‌డేట్ అయింది'
              : (auth.errorMessage ?? 'అప్‌డేట్ విఫలమైంది'),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AppAuthProvider>();

    if (!auth.isAuthenticated) {
      return const AuthScreen();
    }

    final user = auth.userProfile;
    if (user == null) {
      return const Scaffold(
        body: Center(child: CircularProgressIndicator()),
      );
    }

    _syncControllers(auth);

    return Scaffold(
      appBar: AppBar(
        title: const Text('మెనూ & ప్రొఫైల్'),
        backgroundColor: Colors.red.shade700,
        foregroundColor: Colors.white,
        actions: [
          IconButton(
            tooltip: 'Logout',
            icon: const Icon(Icons.logout),
            onPressed: () {
              _initialized = false;
              auth.signOut();
            },
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Center(
              child: GestureDetector(
                onTap: _pickProfilePhoto,
                child: CircleAvatar(
                  radius: 44,
                  backgroundImage: _pickedPhotoBytes != null
                      ? MemoryImage(_pickedPhotoBytes!)
                      : (user.photoUrl.isNotEmpty
                          ? NetworkImage(user.photoUrl) as ImageProvider
                          : null),
                  child: (_pickedPhotoBytes == null && user.photoUrl.isEmpty)
                      ? const Icon(Icons.person, size: 40)
                      : null,
                ),
              ),
            ),
            const SizedBox(height: 8),
            Center(
              child: Wrap(
                spacing: 8,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: [
                  Chip(
                    label: Text(
                      user.isAdmin ? 'ADMIN' : 'REPORTER',
                      style: TextStyle(
                        color: user.isAdmin ? Colors.white : Colors.black87,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    backgroundColor: user.isAdmin
                        ? Colors.red.shade700
                        : Colors.grey.shade200,
                  ),
                  if (auth.isDemoMode)
                    ActionChip(
                      avatar: const Icon(Icons.swap_horiz, size: 18),
                      label: Text(
                        user.isAdmin ? 'Switch to Reporter' : 'Switch to Admin',
                      ),
                      onPressed: auth.toggleDemoRole,
                    ),
                ],
              ),
            ),

            // Role-Based Security: Manage Ads button ONLY visible when role == 'admin'
            if (auth.isAdmin) ...[
              const SizedBox(height: 12),
              Card(
                color: Colors.amber.shade50,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                  side: BorderSide(color: Colors.amber.shade400),
                ),
                child: ListTile(
                  leading: const Icon(Icons.campaign, color: Colors.red),
                  title: const Text(
                    'Manage Ads (ప్రకటనలు నిర్వహించండి)',
                    style: TextStyle(fontWeight: FontWeight.bold),
                  ),
                  subtitle: const Text('Add, toggle, or delete banner ads'),
                  trailing: const Icon(Icons.arrow_forward_ios, size: 16),
                  onTap: () {
                    Navigator.of(context).push(
                      MaterialPageRoute<void>(
                        builder: (_) => const AdminAdsScreen(),
                      ),
                    );
                  },
                ),
              ),
            ],

            const SizedBox(height: 16),
            TextField(
              controller: _nameController,
              decoration: const InputDecoration(
                labelText: 'Reporter Name (పేరు)',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _designationController,
              decoration: const InputDecoration(
                labelText: 'Designation (హోదా)',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _phoneController,
              keyboardType: TextInputType.phone,
              decoration: const InputDecoration(
                labelText: 'Phone',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              initialValue: _selectedDistrict,
              decoration: const InputDecoration(
                labelText: 'District (జిల్లా)',
                border: OutlineInputBorder(),
              ),
              items: AppConstants.districts
                  .map((d) => DropdownMenuItem(value: d, child: Text(d)))
                  .toList(),
              onChanged: (val) {
                if (val != null) setState(() => _selectedDistrict = val);
              },
            ),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              initialValue: _selectedMandal,
              decoration: const InputDecoration(
                labelText: 'Mandal (మండలం)',
                border: OutlineInputBorder(),
              ),
              items: AppConstants.mandals
                  .map((m) => DropdownMenuItem(value: m, child: Text(m)))
                  .toList(),
              onChanged: (val) {
                if (val != null) setState(() => _selectedMandal = val);
              },
            ),
            const SizedBox(height: 16),
            ElevatedButton.icon(
              onPressed: auth.isLoading ? null : _saveProfile,
              icon: const Icon(Icons.save),
              label: const Text('Save Profile'),
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.red.shade700,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 14),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
