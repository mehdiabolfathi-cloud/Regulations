# هر قابلیت کجاست

| موضوع | فایل (پوشه js) |
|---|---|
| ذخیره و بارگذاری داده | core.js |
| پایگاه داده مرورگر، کتابخانه‌های PDF/OCR | storage.js |
| اعتبارسنجی داده ورودی | integrity.js |
| پشتیبان و بازیابی | backup.js |
| وضعیت صفحه، پوسته، فونت | state.js |
| نرمال‌سازی فارسی | text.js |
| تفکیک ماده‌ها | articles.js |
| تاریخ، شماره، هایلایت | format.js |
| منو و جابه‌جایی | navigation.js |
| خانه، متن مقرره، جستجو | view-home.js |
| یادداشت، نشانه، پیوندها، جستجوی پیشرفته | view-lists.js |
| فرم، تنظیمات، صفحه پشتیبان | view-forms.js |
| رسم صفحه | render.js |
| چاپ و خروجی | export.js |
| ترجمه، کپی، اشتراک | share.js |
| خواندن فایل (Word/PDF/عکس) | files.js |
| ارتباط مواد | relations.js |
| ذخیره تنظیمات | settings.js |
| کار دکمه‌ها (data-a) | actions.js |
| لمس، تایپ، دسترس‌پذیری | events.js |
| راه‌اندازی | main.js |
| آیکون‌ها | icons.js |

استایل (پوشه css، ترتیب مهم است؛ فایل بعدی بر قبلی غلبه دارد):
base → features → dialogs-forms → modern → backup → reading

## قواعد تغییر
1. بعد از هر تغییر، نام کش C را در sw.js عوض کنید.
2. فایل تازه را به index.html و فهرست A در sw.js اضافه کنید.
3. `python3 tests/smoke.py` را اجرا کنید (نیازمند playwright). اگر تغییر رفتار عمدی است، baseline را تازه کنید.
4. برای باز کردن با کلیک روی گوشی: `python3 build.py` و استفاده از dist/index.html (آن را دستی ویرایش نکنید).
| پشتیبان بزرگ (ZIP) | bigbackup.js |
| جستجوی صفحه اصلی (Worker) | search.js |
| متن مقرره بر حسب نیاز | textstore.js |
| محل آخرین مطالعه | position.js |

## انتشار نسخه‌ی تازه
سه جا با هم عوض شود: APP_VERSION در js/core.js، فایل version.json، نام کش C در sw.js. وگرنه دکمه‌ی «به روز رسانی» نسخه‌ی تازه را نمی‌بیند یا نصب نمی‌کند (تست tests/test_update.py).
