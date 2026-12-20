DateTime? parseDateTime(dynamic value) {
  if (value == null) return null;
  if (value is DateTime) return value;
  if (value is String && value.isNotEmpty) return DateTime.tryParse(value);
  return null;
}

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
  final DateTime? subscriptionExpiry;
  final String aadharFrontUrl;
  final String aadharBackUrl;
  final String paymentProofUrl;
  final String paymentPlan; // 'monthly' or 'yearly'
  final String approvalStatus; // 'pending', 'approved', 'rejected'
  final String accountType; // 'reporter' or 'poster_maker'
  final String customBrandName;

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
    this.aadharFrontUrl = '',
    this.aadharBackUrl = '',
    this.paymentProofUrl = '',
    this.paymentPlan = 'monthly',
    this.approvalStatus = 'approved',
    this.accountType = 'reporter',
    this.customBrandName = '',
  });

  bool get isAdmin => role == 'admin';
  bool get isApproved => approvalStatus == 'approved' || isAdmin;
  bool get isPosterMaker => accountType == 'poster_maker';

  bool get hasActiveSubscription {
    if (!isSubscribed) return false;
    if (subscriptionExpiry == null) return false;
    return subscriptionExpiry!.isAfter(DateTime.now());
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
      subscriptionExpiry: parseDateTime(map['subscriptionExpiry']),
      aadharFrontUrl: (map['aadharFrontUrl'] as String?) ?? '',
      aadharBackUrl: (map['aadharBackUrl'] as String?) ?? '',
      paymentProofUrl: (map['paymentProofUrl'] as String?) ?? '',
      paymentPlan: (map['paymentPlan'] as String?) ?? 'monthly',
      approvalStatus: (map['approvalStatus'] as String?) ?? 'approved',
      accountType: (map['accountType'] as String?) ?? 'reporter',
      customBrandName: (map['customBrandName'] as String?) ?? '',
    );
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
      'subscriptionExpiry': subscriptionExpiry?.toIso8601String(),
      'aadharFrontUrl': aadharFrontUrl,
      'aadharBackUrl': aadharBackUrl,
      'paymentProofUrl': paymentProofUrl,
      'paymentPlan': paymentPlan,
      'approvalStatus': approvalStatus,
      'accountType': accountType,
      'customBrandName': customBrandName,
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
    DateTime? subscriptionExpiry,
    String? aadharFrontUrl,
    String? aadharBackUrl,
    String? paymentProofUrl,
    String? paymentPlan,
    String? approvalStatus,
    String? accountType,
    String? customBrandName,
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
      aadharFrontUrl: aadharFrontUrl ?? this.aadharFrontUrl,
      aadharBackUrl: aadharBackUrl ?? this.aadharBackUrl,
      paymentProofUrl: paymentProofUrl ?? this.paymentProofUrl,
      paymentPlan: paymentPlan ?? this.paymentPlan,
      approvalStatus: approvalStatus ?? this.approvalStatus,
      accountType: accountType ?? this.accountType,
      customBrandName: customBrandName ?? this.customBrandName,
    );
  }
}
