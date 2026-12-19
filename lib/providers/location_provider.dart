import 'package:flutter/foundation.dart';

import '../core/constants/app_constants.dart';
import '../models/location_item.dart';
import '../services/neon_api_service.dart';

class LocationProvider extends ChangeNotifier {
  final NeonApiService? neonApi;
  final bool isDemoMode;

  List<LocationItem> _locations = [];
  bool _isLoading = false;
  String? _errorMessage;

  LocationProvider({this.neonApi, this.isDemoMode = false}) {
    if (isDemoMode || neonApi == null) {
      _seedFallback();
    } else {
      refreshLocations();
    }
  }

  List<LocationItem> get locations => _locations;
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;

  List<String> get districts {
    final set = _locations.map((e) => e.district).toSet().toList();
    return set.isEmpty ? AppConstants.districts : set;
  }

  List<String> get mandals {
    final set = _locations.map((e) => e.mandal).toSet().toList();
    return set.isEmpty ? AppConstants.mandals : set;
  }

  List<String> mandalsForDistrict(String district) {
    final filtered = _locations
        .where((e) => e.district == district)
        .map((e) => e.mandal)
        .toSet()
        .toList();
    return filtered.isEmpty ? mandals : filtered;
  }

  void _seedFallback() {
    var idx = 1;
    final list = <LocationItem>[];
    AppConstants.districtMandals.forEach((district, mandalList) {
      for (final mandal in mandalList) {
        list.add(
          LocationItem(id: 'loc-${idx++}', district: district, mandal: mandal),
        );
      }
    });
    _locations = list;
  }

  Future<void> refreshLocations() async {
    if (neonApi == null) return;
    _isLoading = true;
    _errorMessage = null;
    notifyListeners();
    try {
      final fetched = await neonApi!.fetchLocations();
      if (fetched.isNotEmpty) {
        _locations = fetched;
      } else {
        _seedFallback();
      }
    } catch (e) {
      _errorMessage = e.toString().replaceFirst('Exception: ', '');
      if (_locations.isEmpty) _seedFallback();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<bool> addLocation({
    required String district,
    required String mandal,
  }) async {
    _errorMessage = null;
    if (isDemoMode || neonApi == null) {
      _locations = [
        ..._locations,
        LocationItem(
          id: 'loc-${DateTime.now().millisecondsSinceEpoch}',
          district: district.trim(),
          mandal: mandal.trim(),
        ),
      ];
      notifyListeners();
      return true;
    }

    try {
      final created = await neonApi!.addLocation(
        district: district,
        mandal: mandal,
      );
      _locations = [..._locations, created];
      notifyListeners();
      return true;
    } catch (e) {
      _errorMessage = e.toString().replaceFirst('Exception: ', '');
      notifyListeners();
      return false;
    }
  }

  Future<void> deleteLocation(String id) async {
    if (isDemoMode || neonApi == null) {
      _locations = _locations.where((e) => e.id != id).toList();
      notifyListeners();
      return;
    }
    try {
      await neonApi!.deleteLocation(id);
      _locations = _locations.where((e) => e.id != id).toList();
      notifyListeners();
    } catch (e) {
      _errorMessage = e.toString().replaceFirst('Exception: ', '');
      notifyListeners();
    }
  }
}
