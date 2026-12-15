# 3C-PRO


### Çalışma Kuralları

- Herkes kendi branch'inde geliştirme yapmalıdır.
- `main` ve `develop` üzerinde doğrudan geliştirme yapılmamalıdır.
- Geliştirmeye başlamadan önce `develop` ile senkronizasyon sağlanmalıdır.
- Tamamlanan geliştirmeler Pull Request ile `develop` branch'ine aktarılmalıdır.
- Merge öncesinde kod incelemesi ve test yapılmalıdır.
- Yalnızca stabil sürümler `develop` üzerinden `main` branch'ine aktarılmalıdır.
- Ortak branch'lerde force push yapılmamalıdır.
- API key, token ve şifreler repository'ye eklenmemelidir. <3

### Commit mesajları İngilizce, kısa ve açıklayıcı olmalıdır.

Örnekler:
- `feat(extension): add function detection`
- `fix(ml): resolve prediction error`
- `docs(repo): update README`
- `test(llm): add integration tests`
