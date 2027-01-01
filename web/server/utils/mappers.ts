import { resolvePrivateMediaUrl } from "../services/r2";

export function mapUserRow(row: Record<string, unknown>, resolvePrivate = false) {
  const resolve = (val: unknown) => {
    const s = String(val || "");
    return resolvePrivate ? resolvePrivateMediaUrl(s) : s;
  };
  return {
    uid: row.uid,
    email: row.email,
    name: row.name,
    designation: row.designation,
    phone: row.phone,
    photoUrl: resolve(row.photo_url),
    district: row.district,
    mandal: row.mandal,
    role: row.role,
    isSubscribed: row.is_subscribed,
    subscriptionExpiry: row.subscription_expiry,
    aadharFrontUrl: resolve(row.aadhar_front_url),
    aadharBackUrl: resolve(row.aadhar_back_url),
    paymentProofUrl: resolve(row.payment_proof_url),
    paymentPlan: row.payment_plan || "",
    approvalStatus: row.approval_status || "approved",
    createdAt: row.created_at || null,
    termsAcceptedAt: row.terms_accepted_at || null,
    termsVersion: row.terms_version || "v1.0",
    accountType: row.account_type || "reporter",
    customBrandName: row.custom_brand_name || "",
  };
}

export function mapNewsRow(row: Record<string, unknown>) {
  return {
    postId: row.post_id,
    reporterUid: row.reporter_uid || "",
    headline: row.headline,
    subHeading: row.sub_heading || "",
    bodyText: row.body_text,
    imageUrl: row.image_url,
    district: row.district,
    mandal: row.mandal,
    reporterName: row.reporter_name,
    reporterPhone: row.reporter_phone,
    reporterPhotoUrl: resolvePrivateMediaUrl(String(row.reporter_photo_url || "")),
    template: row.template || "paperCut",
    brandName: row.brand_name || "",
    isPublicFeed: row.is_public_feed !== false,
    viewsCount: Number(row.views_count) || 0,
    createdAt: row.created_at,
    expireAt: row.expire_at,
  };
}

export function mapAdRow(row: Record<string, unknown>) {
  return {
    adId: row.ad_id,
    imageUrl: row.image_url,
    title: row.title,
    clickUrl: row.click_url,
    targetMandal: row.target_mandal,
    adType: row.ad_type || "standard",
    showAfterNews:
      row.show_after_news === null || row.show_after_news === undefined
        ? 4
        : Math.max(0, Number(row.show_after_news)),
    extraImages: Array.isArray(row.extra_images) ? row.extra_images : [],
    extraLinks: Array.isArray(row.extra_links) ? row.extra_links : [],
    isActive: row.is_active,
    expireAt: row.expire_at || null,
    createdAt: row.created_at,
  };
}
