-- Sửa lời đề "Mua 3 gói bánh giá 4 nghìn đồng một cái" thành "một gói". Chỉ đổi chữ, đáp án giữ nguyên.
UPDATE "Question" SET "text" = regexp_replace("text", '^(Mua [0-9]+ (quyển|cây|hộp|gói) .* nghìn đồng một )cái,', '\1\2,')
WHERE "text" ~ '^Mua [0-9]+ (quyển|cây|hộp|gói) .* nghìn đồng một cái,';
