import 'package:flutter/foundation.dart';

import '../core/constants/app_constants.dart';
import '../models/location_item.dart';
import '../services/neon_api_service.dart';

class LocationProvider extends ChangeNotifier {
  final NeonApiService? neonApi;
  final bool isDemoMode;

  List<LocationItem> _locations = [];
  List<LocationItem> _availableReporterLocations = [];
  int _monthlyPrice = 99;
  int _yearlyPrice = 999;
  int _posterMonthlyPrice = 99;
  int _posterYearlyPrice = 999;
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
  List<LocationItem> get availableReporterLocations => _availableReporterLocations;
  int get monthlyPrice => _monthlyPrice;
  int get yearlyPrice => _yearlyPrice;
  int get posterMonthlyPrice => _posterMonthlyPrice;
  int get posterYearlyPrice => _posterYearlyPrice;
  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;

  List<String> get districts {
    final set = _locations.map((e) => e.district).toSet().toList();
    return (set.isEmpty && isDemoMode) ? AppConstants.districts : set;
  }

  List<String> get mandals {
    final set = _locations.map((e) => e.mandal).toSet().toList();
    return (set.isEmpty && isDemoMode) ? AppConstants.mandals : set;
  }

  List<String> mandalsForDistrict(String district) {
    final filtered = _locations
        .where((e) => e.district == district)
        .map((e) => e.mandal)
        .toSet()
        .toList();
    return filtered;
  }

  List<String> get availableReporterDistricts {
    if (isDemoMode) return districts;
    return _availableReporterLocations.map((e) => e.district).toSet().toList();
  }

  List<String> availableReporterMandalsForDistrict(String district) {
    if (isDemoMode) return mandalsForDistrict(district);
    return _availableReporterLocations
        .where((e) => e.district == district)
        .map((e) => e.mandal)
        .toSet()
        .toList();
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
      final results = await Future.wait<List<LocationItem>>([
        neonApi!.fetchLocations(),
        neonApi!.fetchLocations(availableFor: 'reporter'),
      ]);
      _locations = results[0];
      _availableReporterLocations = results[1];
      final prices = await neonApi!.fetchPlanPrices().catchError(
        (_) => (
          monthly: _monthlyPrice,
          yearly: _yearlyPrice,
          posterMonthly: _posterMonthlyPrice,
          posterYearly: _posterYearlyPrice,
        ),
      );
      _monthlyPrice = prices.monthly;
      _yearlyPrice = prices.yearly;
      _posterMonthlyPrice = prices.posterMonthly;
      _posterYearlyPrice = prices.posterYearly;
    } catch (e) {
      _errorMessage = e.toString().replaceFirst('Exception: ', '');
      if (isDemoMode && _locations.isEmpty) _seedFallback();
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  Future<void> refreshAvailableReporterLocations() async {
    if (neonApi == null || isDemoMode) return;
    if (_locations.isEmpty) {
      await refreshLocations();
      return;
    }
    _errorMessage = null;
    try {
      _availableReporterLocations = await neonApi!.fetchLocations(
        availableFor: 'reporter',
      );
      notifyListeners();
    } catch (e) {
      _errorMessage = e.toString().replaceFirst('Exception: ', '');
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
