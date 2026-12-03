import 'package:flutter/foundation.dart' show kIsWeb;

/// Enables same-origin API/media proxying only in the N1-hosted Web build.
/// Native Android/iOS builds keep their existing direct-to-source networking.
const bool kHgWebProxyEnabled = bool.fromEnvironment(
  'HG_WEB_PROXY_ENABLED',
  defaultValue: false,
);

String hgWebProxyUrl(String value) {
  if (!kIsWeb || !kHgWebProxyEnabled) return value;
  final target = Uri.tryParse(value.trim());
  if (target == null ||
      (target.scheme != 'http' && target.scheme != 'https') ||
      target.host.isEmpty ||
      target.userInfo.isNotEmpty) {
    return value;
  }
  // Model mappers may already have converted an image/media URL into this
  // same-origin endpoint. Preserve it instead of wrapping it a second time.
  if (target.origin == Uri.base.origin && target.path == '/__proxy') {
    return value;
  }
  return Uri.base
      .resolve('/__proxy')
      .replace(queryParameters: {'url': target.toString()})
      .toString();
}
