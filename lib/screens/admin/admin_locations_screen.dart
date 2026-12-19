import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../providers/auth_provider.dart';
import '../../providers/location_provider.dart';

class AdminLocationsScreen extends StatefulWidget {
  const AdminLocationsScreen({super.key});

  @override
  State<AdminLocationsScreen> createState() => _AdminLocationsScreenState();
}

class _AdminLocationsScreenState extends State<AdminLocationsScreen> {
  static const String _newDistrictOption = '__NEW_DISTRICT__';

  final _formKey = GlobalKey<FormState>();
  final _newDistrictController = TextEditingController();
  final _mandalController = TextEditingController();

  String? _selectedDistrictOption;
  bool _isSaving = false;

  @override
  void dispose() {
    _newDistrictController.dispose();
    _mandalController.dispose();
    super.dispose();
  }

  Future<void> _addLocation(String activeOption) async {
    if (!_formKey.currentState!.validate()) return;
    final district = activeOption == _newDistrictOption
        ? _newDistrictController.text.trim()
        : activeOption;

    setState(() => _isSaving = true);
    final provider = context.read<LocationProvider>();
    final ok = await provider.addLocation(
      district: district,
      mandal: _mandalController.text.trim(),
    );
    if (!mounted) return;
    setState(() => _isSaving = false);
    if (ok) {
      _mandalController.clear();
      if (activeOption == _newDistrictOption) {
        _newDistrictController.clear();
        setState(() => _selectedDistrictOption = district);
      }
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('జిల్లా & మండలం జోడించబడింది')),
      );
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(provider.errorMessage ?? 'లోపం జరిగింది')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final isAdmin = context.watch<AppAuthProvider>().isAdmin;
    if (!isAdmin) {
      return Scaffold(
        appBar: AppBar(title: const Text('Districts & Mandals')),
        body: const Center(child: Text('Admin access required.')),
      );
    }

    final locationProvider = context.watch<LocationProvider>();
    final districts = locationProvider.districts;
    final options = [...districts, _newDistrictOption];
    final activeOption = (_selectedDistrictOption != null &&
            options.contains(_selectedDistrictOption))
        ? _selectedDistrictOption!
        : (districts.isNotEmpty ? districts.first : _newDistrictOption);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Manage Districts & Mandals'),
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
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Form(
                  key: _formKey,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const Text(
                        'Select District & Add Mandal',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(height: 12),
                      DropdownButtonFormField<String>(
                        initialValue: activeOption,
                        decoration: const InputDecoration(
                          labelText: 'Select District (జిల్లా ఎంచుకోండి)',
                          border: OutlineInputBorder(),
                        ),
                        items: [
                          ...districts.map(
                            (d) => DropdownMenuItem(value: d, child: Text(d)),
                          ),
                          const DropdownMenuItem(
                            value: _newDistrictOption,
                            child: Text('+ Add New District (కొత్త జిల్లా)'),
                          ),
                        ],
                        onChanged: (val) {
                          if (val != null) {
                            setState(() => _selectedDistrictOption = val);
                          }
                        },
                      ),
                      if (activeOption == _newDistrictOption) ...[
                        const SizedBox(height: 12),
                        TextFormField(
                          controller: _newDistrictController,
                          decoration: const InputDecoration(
                            labelText: 'New District Name (కొత్త జిల్లా పేరు)',
                            border: OutlineInputBorder(),
                          ),
                          validator: (v) => (v == null || v.trim().isEmpty)
                              ? 'District required'
                              : null,
                        ),
                      ],
                      const SizedBox(height: 12),
                      TextFormField(
                        controller: _mandalController,
                        decoration: const InputDecoration(
                          labelText: 'Mandal Name (మండలం పేరు)',
                          border: OutlineInputBorder(),
                        ),
                        validator: (v) => (v == null || v.trim().isEmpty)
                            ? 'Mandal required'
                            : null,
                      ),
                      const SizedBox(height: 14),
                      ElevatedButton.icon(
                        onPressed:
                            _isSaving ? null : () => _addLocation(activeOption),
                        icon: const Icon(Icons.add_location_alt),
                        label: const Text('Add Mandal'),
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
              'Configured Locations (${locationProvider.locations.length})',
              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 8),
            ListView.builder(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              itemCount: locationProvider.locations.length,
              itemBuilder: (context, index) {
                final item = locationProvider.locations[index];
                return Card(
                  margin: const EdgeInsets.only(bottom: 8),
                  child: ListTile(
                    leading: const Icon(Icons.location_on, color: Colors.red),
                    title: Text(item.mandal),
                    subtitle: Text(item.district),
                    trailing: IconButton(
                      icon: const Icon(Icons.delete, color: Colors.red),
                      onPressed: () =>
                          locationProvider.deleteLocation(item.id),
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
