# موقع البورتفوليو: دليل الإضافة والتعديل

الموقع: https://mehdi3mh.github.io

كل محتوى الموقع موجود في ملفين، ولا تحتاج إلى لمس الكود:

| الملف | ماذا فيه |
|---|---|
| `content/projects.json` | المشاريع: العنوان، الوصف، الأرقام، الفقرات، الصور والفيديوهات (بالعربية والفرنسية والإنجليزية) |
| `content/site.json` | الاسم، النبذة، المسار الزمني، المهارات، البريد والهاتف، نصوص الواجهة |
| `media/` | كل الصور والفيديوهات |

## 1. إضافة صورة أو فيديو (الطريقة السهلة)

افتح Terminal داخل مجلد الموقع ثم:

```bash
# عرض أسماء المشاريع (id)
python3 tools/add_media.py --list

# إضافة صورة
python3 tools/add_media.py misbar ~/Pictures/photo.jpg --ar "وصف بالعربية" --fr "Légende" --en "Caption"

# إضافة فيديو: يقصّه (من الثانية 12 لمدة 10 ثوان) ويضغطه ويحذف الصوت ويصنع صورة الغلاف
python3 tools/add_media.py itri-space ~/Videos/test.mp4 --start 12 --duration 10 --ar "اختبار جديد" --en "New test"

# وضعه أولاً في المعرض (الفيديو الأول يصبح واجهة المشروع)
python3 tools/add_media.py misbar clip.mp4 --first --cover --en "..."

# فيديو طويل: ارفعه على YouTube وضع رقمه فقط (ما بعد v= في الرابط)
python3 tools/add_media.py ctc-dm --youtube XXXXXXXXXXX --en "Full flight"
```

يحتاج إلى `ffmpeg` و`imagemagick` (على Ubuntu: `sudo apt install ffmpeg imagemagick`).

## 2. النشر على الإنترنت

```bash
git add -A
git commit -m "Add media"
git push
```

يظهر التحديث بعد دقيقة إلى دقيقتين.

## 3. التعديل يدوياً

- **تغيير نص:** افتح `content/projects.json` وعدّل الحقول `"en"` و`"fr"` و`"ar"`.
- **إضافة مشروع جديد:** انسخ مشروعاً كاملاً (من `{` إلى `}`) والصقه، ثم غيّر `"id"` (حروف لاتينية بلا فراغات) والنصوص والصور. التصنيفات المتاحة في `categories`: `robotics` و`uav` و`ai` و`iot` و`civil` و`aerospace` و`research`.
- **ترتيب المشاريع:** ترتيبها في الملف هو ترتيبها في الموقع.
- **عنصر وسائط** له أحد الأشكال:
  ```json
  { "type": "image", "src": "media/x.jpg", "caption": { "en": "...", "fr": "...", "ar": "..." } }
  { "type": "video", "src": "media/x.mp4", "poster": "media/x.jpg", "caption": { ... } }
  { "type": "youtube", "id": "XXXXXXXXXXX", "caption": { ... } }
  ```

انتبه للفواصل `,` بين العناصر: خطأ واحد في JSON يوقف الموقع. للتحقق: `python3 -m json.tool content/projects.json > /dev/null && echo OK`

## 4. التجربة على جهازك قبل النشر

```bash
python3 -m http.server 8000
```
ثم افتح http://localhost:8000 (فتح `index.html` مباشرة بالنقر المزدوج لا يعمل).

## حدود مهمة

- GitHub يرفض أي ملف أكبر من 100 MB، ويُفضَّل أن يبقى الموقع كله تحت 1 GB. اجعل كل فيديو أقل من 15 MB، والفيديوهات الطويلة على YouTube.
- اللغة تُختار تلقائياً حسب لغة المتصفح، ويمكن فرضها بالرابط: `?lang=ar` أو `?lang=fr` أو `?lang=en`.
- رابط مباشر لمشروع: `https://mehdi3mh.github.io/#/misbar`
