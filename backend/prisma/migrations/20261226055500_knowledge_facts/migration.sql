-- Cập nhật ba câu Kiến thức. Chỉ sửa khi nội dung còn nguyên như bản gốc, để không ghi đè câu quản trị viên đã sửa.
UPDATE "Question" SET "text" = 'Vịnh Hạ Long nằm ở địa phương nào?', "explanation" = 'Vịnh Hạ Long nằm ở Quảng Ninh, kề quần đảo Cát Bà của Hải Phòng.'
WHERE "text" = 'Vịnh Hạ Long thuộc tỉnh nào?' AND "explanation" = 'Thành phố Hạ Long nằm bên bờ vịnh, thuộc tỉnh Quảng Ninh.';
UPDATE "Question" SET "explanation" = 'Fansipan thuộc dãy Hoàng Liên Sơn, cao 3.147,3 m theo số đo công bố năm 2019.'
WHERE "text" = 'Đỉnh núi nào cao nhất Việt Nam?' AND "explanation" = 'Fansipan thuộc dãy Hoàng Liên Sơn, cao khoảng 3.143 m.';
UPDATE "Question" SET "options" = array_replace("options", 'Messier 31', 'Xoáy Nước'), "explanation" = 'Kính thiên văn Chân trời sự kiện chụp hố đen ở tâm Messier 87, cách Trái Đất khoảng 55 triệu năm ánh sáng.'
WHERE "text" = 'Bức ảnh hố đen đầu tiên, công bố năm 2019, chụp hố đen ở thiên hà nào?' AND "explanation" = 'Kính thiên văn Chân trời sự kiện chụp hố đen ở tâm Messier 87. Messier 31 chính là Tiên Nữ.';
