class LocationItem {
  final String id;
  final String district;
  final String mandal;

  const LocationItem({
    required this.id,
    required this.district,
    required this.mandal,
  });

  factory LocationItem.fromJson(Map<String, dynamic> json) {
    return LocationItem(
      id: (json['id'] as String?) ?? '',
      district: (json['district'] as String?) ?? '',
      mandal: (json['mandal'] as String?) ?? '',
    );
  }
}
