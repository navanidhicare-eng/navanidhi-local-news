import 'package:cloud_firestore/cloud_firestore.dart';

class UserModel {
  final String uid;
  final String name;
  final String designation;
  final String phone;
  final String photoUrl;
  final String district;
  final String mandal;
  final String role; // 'reporter' or 'admin'
  final bool isSubscribed;
  final Timestamp? subscriptionExpiry;

  const UserModel({
    required this.uid,
    required this.name,
    required this.designation,
    required this.phone,
    required this.photoUrl,
    required this.district,
    required this.mandal,
    this.role = 'reporter',
    this.isSubscribed = false,
    this.subscriptionExpiry,
  });

  bool get isAdmin => role == 'admin';

  bool get hasActiveSubscription {
    if (!isSubscribed) return false;
    if (subscriptionExpiry == null) return false;
    return subscriptionExpiry!.toDate().isAfter(DateTime.now());
  }

  factory UserModel.fromMap(Map<String, dynamic> map, {String? docId}) {
    return UserModel(
      uid: (map['uid'] as String?) ?? docId ?? '',
      name: (map['name'] as String?) ?? '',
      designation: (map['designation'] as String?) ?? 'News Reporter',
      phone: (map['phone'] as String?) ?? '',
      photoUrl: (map['photoUrl'] as String?) ?? '',
      district: (map['district'] as String?) ?? 'అనకాపల్లి',
      mandal: (map['mandal'] as String?) ?? 'అనకాపల్లి',
      role: (map['role'] as String?) ?? 'reporter',
      isSubscribed: (map['isSubscribed'] as bool?) ?? false,
      subscriptionExpiry: map['subscriptionExpiry'] as Timestamp?,
    );
  }

  factory UserModel.fromFirestore(DocumentSnapshot<Map<String, dynamic>> doc) {
    final data = doc.data() ?? <String, dynamic>{};
    return UserModel.fromMap(data, docId: doc.id);
  }

  Map<String, dynamic> toMap() {
    return {
      'uid': uid,
      'name': name,
      'designation': designation,
      'phone': phone,
      'photoUrl': photoUrl,
      'district': district,
      'mandal': mandal,
      'role': role,
      'isSubscribed': isSubscribed,
      'subscriptionExpiry': subscriptionExpiry,
    };
  }

  UserModel copyWith({
    String? uid,
    String? name,
    String? designation,
    String? phone,
    String? photoUrl,
    String? district,
    String? mandal,
    String? role,
    bool? isSubscribed,
    Timestamp? subscriptionExpiry,
  }) {
    return UserModel(
      uid: uid ?? this.uid,
      name: name ?? this.name,
      designation: designation ?? this.designation,
      phone: phone ?? this.phone,
      photoUrl: photoUrl ?? this.photoUrl,
      district: district ?? this.district,
      mandal: mandal ?? this.mandal,
      role: role ?? this.role,
      isSubscribed: isSubscribed ?? this.isSubscribed,
      subscriptionExpiry: subscriptionExpiry ?? this.subscriptionExpiry,
    );
  }
}
