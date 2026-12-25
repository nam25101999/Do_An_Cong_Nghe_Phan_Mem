import type { Difficulty } from '../src/generated/prisma/client.js';
import type { Row } from './questions.js';

// Câu kiến thức viết tay. Mỗi dòng: đề bài | ĐÁP ÁN ĐÚNG | sai | sai | sai | giải thích
const parse = (lines: string): Row[] => lines.trim().split('\n').map(line => {
  const [text, a, b, c, d, explanation, ...rest] = line.split('|').map(s => s.trim());
  if (!explanation || rest.length) throw new Error(`Câu kiến thức sai định dạng: ${line}`);
  return [text!, [a!, b!, c!, d!], explanation];
});

export const KNOWLEDGE: Record<Difficulty, Row[]> = {
  EASY: parse(`
Nước nào giáp Việt Nam ở phía bắc?|Trung Quốc|Lào|Campuchia|Thái Lan|Việt Nam giáp Trung Quốc ở phía bắc, giáp Lào và Campuchia ở phía tây.
Kinh đô của triều Nguyễn đặt ở đâu?|Huế|Hà Nội|Hoa Lư|Hội An|Triều Nguyễn đóng đô ở Phú Xuân, tức Huế ngày nay.
Tết Nguyên đán của người Việt tính theo lịch nào?|Âm lịch|Dương lịch|Lịch Maya|Lịch Hồi giáo|Tết Nguyên đán là ngày mùng 1 tháng Giêng âm lịch.
Bánh chưng ngày Tết thường được gói bằng lá gì?|Lá dong|Lá sen|Lá trầu|Lá tre|Lá dong bản to, dai và cho bánh màu xanh đẹp.
Bánh phở được làm từ nguyên liệu chính nào?|Gạo|Lúa mì|Ngô|Khoai lang|Bánh phở làm từ bột gạo tráng mỏng rồi thái sợi.
Quốc ca Việt Nam có tên là gì?|Tiến quân ca|Lên đàng|Giải phóng miền Nam|Diệt phát xít|Tiến quân ca được chọn làm quốc ca từ năm 1945.
Vệ tinh tự nhiên của Trái Đất là gì?|Mặt Trăng|Mặt Trời|Sao Hỏa|Sao Kim|Mặt Trăng quay quanh Trái Đất khoảng 27 ngày một vòng.
Hành tinh nào lớn nhất hệ Mặt Trời?|Sao Mộc|Sao Thổ|Trái Đất|Sao Hải Vương|Sao Mộc có đường kính gấp khoảng 11 lần Trái Đất.
Trộn màu vẽ xanh dương với màu vàng được màu gì?|Xanh lá|Tím|Cam|Nâu|Xanh dương pha với vàng cho màu xanh lá.
Con người hít thở bằng cơ quan nào?|Phổi|Dạ dày|Gan|Thận|Phổi lấy oxy vào máu và thải khí cacbonic ra ngoài.
Khi quang hợp, cây xanh hấp thụ khí nào?|Cacbonic|Oxy|Nitơ|Heli|Cây dùng khí cacbonic, nước và ánh sáng để tạo đường, đồng thời thải ra oxy.
Loài côn trùng nào làm ra mật?|Ong|Kiến|Chuồn chuồn|Muỗi|Ong thợ hút mật hoa về tổ và biến nó thành mật ong.
Nhện có bao nhiêu chân?|8|6|10|4|Nhện thuộc lớp hình nhện, có 8 chân.
Côn trùng trưởng thành thường có bao nhiêu chân?|6|8|4|10|Có ba đôi chân là một đặc điểm của côn trùng.
Kim tự tháp Giza nằm ở nước nào?|Ai Cập|Hy Lạp|Ấn Độ|Mexico|Quần thể Giza nằm gần thủ đô Cairo của Ai Cập.
Tháp Eiffel nằm ở thành phố nào?|Paris|London|Rome|Berlin|Tháp Eiffel khánh thành năm 1889 tại Paris, Pháp.
Thủ đô của Nhật Bản là thành phố nào?|Tokyo|Osaka|Kyoto|Seoul|Tokyo là thủ đô hiện nay; Kyoto là cố đô.
Thủ đô của Thái Lan là thành phố nào?|Bangkok|Chiang Mai|Phuket|Viêng Chăn|Viêng Chăn là thủ đô của Lào.
Mỗi đội bóng đá 11 người có bao nhiêu thủ môn trên sân?|1|2|3|11|Mỗi đội có một thủ môn và mười cầu thủ khác.
Giải bóng đá World Cup nam được tổ chức mấy năm một lần?|4 năm|2 năm|3 năm|5 năm|Từ năm 1930 giải diễn ra bốn năm một lần, trừ hai kỳ bị hủy vì chiến tranh.
Biểu tượng Olympic có bao nhiêu vòng tròn?|5|4|6|7|Năm vòng tròn lồng vào nhau tượng trưng cho năm châu lục.
Đàn bầu của Việt Nam có mấy dây?|1|2|4|16|Đàn bầu còn gọi là độc huyền cầm, nghĩa là đàn một dây.
Trong truyền thuyết, Thánh Gióng cưỡi con vật gì ra trận?|Ngựa sắt|Voi chín ngà|Rồng vàng|Hổ trắng|Thánh Gióng cưỡi ngựa sắt phun lửa đánh giặc Ân.
Theo truyền thuyết, Âu Cơ sinh ra bọc bao nhiêu trứng?|100|50|10|1000|Bọc trăm trứng nở trăm con: 50 người theo cha xuống biển, 50 người theo mẹ lên núi.
Trong truyền thuyết, Sơn Tinh đánh nhau với ai để cưới Mị Nương?|Thủy Tinh|Thạch Sanh|Lạc Long Quân|An Dương Vương|Thủy Tinh dâng nước đánh Sơn Tinh, câu chuyện giải thích nạn lũ lụt hằng năm.
Mặt Trời mọc ở hướng nào?|Đông|Tây|Nam|Bắc|Trái Đất tự quay từ tây sang đông nên ta thấy Mặt Trời mọc ở hướng đông.
Loài chim nào sau đây không biết bay?|Đà điểu|Đại bàng|Bồ câu|Chim én|Đà điểu quá nặng để bay nhưng chạy rất nhanh.
Loài vật nào cao nhất thế giới?|Hươu cao cổ|Voi châu Phi|Lạc đà|Ngựa vằn|Hươu cao cổ đực có thể cao hơn 5 m.
Loài vật nào chạy nhanh nhất trên cạn?|Báo săn|Sư tử|Ngựa|Linh dương|Báo săn có thể đạt khoảng 100 km/h trong quãng ngắn.
Trên máy tính chạy Windows, tổ hợp phím Ctrl + C dùng để làm gì?|Sao chép|Dán|Cắt|Hoàn tác|Ctrl + C là sao chép, Ctrl + V là dán, Ctrl + X là cắt, Ctrl + Z là hoàn tác.
Châu lục nào có diện tích lớn nhất?|Châu Á|Châu Phi|Châu Âu|Châu Đại Dương|Châu Á chiếm khoảng 30% diện tích đất liền của Trái Đất.
Trong truyện Tấm Cám, Tấm ẩn trong quả gì để về ở với bà lão?|Quả thị|Quả bưởi|Quả mít|Quả bầu|Bà lão nói “thị ơi thị rụng bị bà” rồi mang quả thị về nhà.
Số La Mã X bằng bao nhiêu?|10|5|50|100|V là 5, X là 10, L là 50, C là 100.
Tháng nào trong năm có ít ngày nhất?|Tháng Hai|Tháng Tư|Tháng Sáu|Tháng Mười Một|Tháng Hai có 28 ngày, năm nhuận có 29 ngày.
Ngày Nhà giáo Việt Nam là ngày nào?|20 tháng 11|8 tháng 3|27 tháng 2|1 tháng 6|27 tháng 2 là Ngày Thầy thuốc Việt Nam.
Quốc khánh Việt Nam là ngày nào?|2 tháng 9|30 tháng 4|1 tháng 5|19 tháng 8|Ngày 2 tháng 9 năm 1945, Tuyên ngôn Độc lập được đọc tại Ba Đình.
Nước ở thể rắn gọi là gì?|Nước đá|Hơi nước|Sương mù|Dung nham|Nước có ba thể: rắn là nước đá, lỏng là nước, khí là hơi nước.
Vật nào hút được đinh sắt?|Nam châm|Thước gỗ|Cốc thủy tinh|Cục tẩy|Nam châm hút các vật làm từ sắt, niken và coban.
`),
  MEDIUM: parse(`
Ai sáng tác Tiến quân ca?|Văn Cao|Trịnh Công Sơn|Phạm Tuyên|Đỗ Nhuận|Nhạc sĩ Văn Cao viết bài hát này cuối năm 1944.
Khoáng vật tự nhiên nào cứng nhất trên thang Mohs?|Kim cương|Thạch anh|Hoàng ngọc|Đá tan|Kim cương đạt mức 10, cao nhất trên thang Mohs.
Ký hiệu hóa học của sắt là gì?|Fe|Ir|S|St|Fe bắt nguồn từ tên Latinh “ferrum”.
Khí cacbonic có công thức hóa học là gì?|CO₂|CO|O₂|CH₄|Mỗi phân tử có một nguyên tử cacbon và hai nguyên tử oxy.
Sông nào dài nhất châu Á?|Trường Giang|Mê Kông|Hoàng Hà|Sông Hằng|Trường Giang dài khoảng 6.300 km, chảy hoàn toàn trong Trung Quốc.
Đỉnh núi nào cao nhất thế giới so với mực nước biển?|Everest|K2|Kilimanjaro|Phú Sĩ|Everest cao khoảng 8.849 m, thuộc dãy Himalaya.
Thủ đô của Canada là thành phố nào?|Ottawa|Toronto|Vancouver|Montréal|Toronto đông dân nhất nhưng thủ đô là Ottawa.
Thủ đô của Brazil là thành phố nào?|Brasília|Rio de Janeiro|São Paulo|Buenos Aires|Brasília thay Rio de Janeiro làm thủ đô từ năm 1960.
Đảo nào lớn nhất Việt Nam?|Phú Quốc|Cát Bà|Côn Sơn|Lý Sơn|Phú Quốc rộng gần 600 km².
Hồ nước ngọt tự nhiên lớn nhất Việt Nam là hồ nào?|Hồ Ba Bể|Hồ Gươm|Hồ Xuân Hương|Hồ Tây|Hồ Ba Bể nằm trong Vườn quốc gia Ba Bể, rộng khoảng 500 ha.
Quốc gia nào có diện tích nhỏ nhất thế giới?|Vatican|Monaco|Singapore|Malta|Thành Vatican rộng chưa đến 0,5 km², nằm trong lòng Rome.
Ai lãnh đạo khởi nghĩa Lam Sơn?|Lê Lợi|Nguyễn Huệ|Trần Hưng Đạo|Đinh Bộ Lĩnh|Khởi nghĩa Lam Sơn (1418–1427) đánh đuổi quân Minh, Lê Lợi lập ra nhà Lê sơ.
Ai soạn Bình Ngô đại cáo?|Nguyễn Trãi|Lý Thường Kiệt|Nguyễn Du|Chu Văn An|Nguyễn Trãi soạn bài cáo thay lời Lê Lợi sau khi thắng quân Minh.
Trường nào thường được xem là đại học đầu tiên của Việt Nam?|Quốc Tử Giám|Đông Kinh Nghĩa Thục|Trường Bưởi|Quốc học Huế|Quốc Tử Giám ở Thăng Long được lập năm 1076.
Ai là người đầu tiên bay vào vũ trụ?|Yuri Gagarin|Neil Armstrong|Buzz Aldrin|Valentina Tereshkova|Gagarin bay một vòng quanh Trái Đất ngày 12 tháng 4 năm 1961.
Người Việt Nam đầu tiên bay vào vũ trụ là ai?|Phạm Tuân|Nguyễn Văn Cốc|Trịnh Xuân Thuận|Bùi Thanh Liêm|Phạm Tuân bay trên tàu Soyuz 37 năm 1980.
Ai nêu ra định luật vạn vật hấp dẫn?|Isaac Newton|Albert Einstein|Galileo Galilei|Michael Faraday|Newton công bố định luật này năm 1687.
Thuyết tương đối gắn với tên tuổi nhà khoa học nào?|Albert Einstein|Isaac Newton|Niels Bohr|Thomas Edison|Einstein công bố thuyết tương đối hẹp năm 1905 và thuyết tương đối rộng năm 1915.
Da người tự tổng hợp được vitamin nào khi gặp ánh nắng?|Vitamin D|Vitamin C|Vitamin A|Vitamin B12|Tia cực tím giúp da tạo ra vitamin D, cần cho xương.
Bệnh scorbut (chảy máu chân răng ở thủy thủ xưa) do thiếu vitamin nào?|Vitamin C|Vitamin D|Vitamin K|Vitamin A|Thủy thủ đi biển dài ngày thiếu rau quả tươi nên thiếu vitamin C.
Tế bào máu nào chuyên chở oxy?|Hồng cầu|Bạch cầu|Tiểu cầu|Huyết tương|Hemoglobin trong hồng cầu gắn với oxy.
Cơ quan nào lọc máu để tạo nước tiểu?|Thận|Gan|Lá lách|Tụy|Hai quả thận lọc khoảng 180 lít dịch mỗi ngày, phần lớn được hấp thu lại.
Cơ quan nào có diện tích lớn nhất ở bên ngoài cơ thể người?|Da|Tóc|Móng|Mắt|Da người trưởng thành rộng khoảng 1,5 đến 2 m².
Đơn vị đo cường độ dòng điện là gì?|Ampe|Vôn|Oát|Ôm|Vôn đo hiệu điện thế, oát đo công suất, ôm đo điện trở.
Đơn vị đo lực trong hệ SI là gì?|Niutơn|Jun|Pascal|Oát|Jun đo năng lượng, pascal đo áp suất, oát đo công suất.
Âm thanh không truyền được qua môi trường nào?|Chân không|Nước|Thép|Không khí|Âm thanh cần vật chất để dao động và lan truyền.
Ai là tác giả của Dế Mèn phiêu lưu ký?|Tô Hoài|Nam Cao|Xuân Diệu|Nguyễn Nhật Ánh|Tô Hoài viết truyện này đầu những năm 1940.
Nhân vật Chí Phèo do nhà văn nào sáng tạo?|Nam Cao|Ngô Tất Tố|Vũ Trọng Phụng|Nguyễn Tuân|Truyện ngắn Chí Phèo của Nam Cao ra mắt năm 1941.
Ai viết vở kịch Romeo và Juliet?|William Shakespeare|Victor Hugo|Molière|Charles Dickens|Shakespeare viết vở kịch này vào khoảng những năm 1590.
Bức tranh Đêm đầy sao là của họa sĩ nào?|Vincent van Gogh|Claude Monet|Pablo Picasso|Salvador Dalí|Van Gogh vẽ bức tranh năm 1889.
Dân ca quan họ gắn liền với vùng đất nào?|Bắc Ninh|Nghệ An|Huế|Cần Thơ|Quan họ là lối hát đối đáp của liền anh, liền chị vùng Kinh Bắc.
Vịnh Hạ Long nằm ở địa phương nào?|Quảng Ninh|Hải Phòng|Ninh Bình|Thanh Hóa|Vịnh Hạ Long nằm ở Quảng Ninh, kề quần đảo Cát Bà của Hải Phòng.
Bộ phận nào của máy tính thực hiện phần lớn các phép tính?|CPU|Ổ cứng|Màn hình|Bộ nguồn|CPU là bộ xử lý trung tâm, thực hiện các lệnh của chương trình.
Một byte gồm bao nhiêu bit?|8|2|10|16|Mỗi byte có 8 bit nên biểu diễn được 256 giá trị.
Khi bắt đầu ván cờ vua, mỗi bên có bao nhiêu quân?|16|12|8|32|Mỗi bên có 8 tốt và 8 quân khác.
Cuộc chạy marathon dài khoảng bao nhiêu?|42 km|21 km|30 km|50 km|Cự ly chính xác là 42,195 km.
Hành tinh nào được gọi là “hành tinh đỏ”?|Sao Hỏa|Sao Mộc|Sao Kim|Sao Thổ|Bề mặt Sao Hỏa có nhiều oxit sắt nên có màu đỏ.
Rừng mưa nhiệt đới nào lớn nhất thế giới?|Amazon|Congo|Daintree|Borneo|Rừng Amazon trải qua nhiều nước Nam Mỹ, phần lớn nằm ở Brazil.
Ai viết cuốn Nguồn gốc các loài?|Charles Darwin|Gregor Mendel|Louis Pasteur|Carl Linnaeus|Cuốn sách năm 1859 trình bày thuyết tiến hóa bằng chọn lọc tự nhiên.
Nguyên tố hóa học nào nhẹ nhất?|Hydro|Heli|Liti|Oxy|Hydro có số hiệu nguyên tử 1 và khối lượng nguyên tử khoảng 1.
`),
  HARD: parse(`
Đinh Bộ Lĩnh lên ngôi và đặt tên nước là gì?|Đại Cồ Việt|Đại Việt|Văn Lang|Vạn Xuân|Năm 968, sau khi dẹp loạn 12 sứ quân, ông đặt quốc hiệu Đại Cồ Việt.
Ai chỉ huy chiến thắng Bạch Đằng năm 1288?|Trần Hưng Đạo|Ngô Quyền|Lê Hoàn|Lý Thường Kiệt|Trần Hưng Đạo dùng trận địa cọc đánh tan thủy quân Nguyên.
Vị vua đầu tiên của triều Nguyễn là ai?|Gia Long|Minh Mạng|Tự Đức|Bảo Đại|Nguyễn Ánh lên ngôi năm 1802, lấy niên hiệu Gia Long.
Vị hoàng đế cuối cùng của Việt Nam là ai?|Bảo Đại|Khải Định|Duy Tân|Hàm Nghi|Bảo Đại thoái vị ngày 30 tháng 8 năm 1945 tại Huế.
Đảng Cộng sản Việt Nam được thành lập năm nào?|1930|1925|1945|1941|Hội nghị hợp nhất các tổ chức cộng sản diễn ra đầu năm 1930.
Hiệp định Paris về chấm dứt chiến tranh ở Việt Nam được ký năm nào?|1973|1954|1968|1975|Hiệp định được ký ngày 27 tháng 1 năm 1973.
Việt Nam gia nhập ASEAN năm nào?|1995|1986|2007|1977|Việt Nam trở thành thành viên thứ bảy của ASEAN tháng 7 năm 1995.
Việt Nam trở thành thành viên Liên Hợp Quốc năm nào?|1977|1945|1995|1986|Việt Nam được kết nạp ngày 20 tháng 9 năm 1977.
Năm 1077, Lý Thường Kiệt chặn quân Tống ở phòng tuyến trên sông nào?|Sông Như Nguyệt|Sông Bạch Đằng|Sông Gianh|Sông Mã|Sông Như Nguyệt là một đoạn của sông Cầu.
Chiến tranh thế giới thứ nhất bắt đầu năm nào?|1914|1918|1939|1905|Chiến tranh nổ ra tháng 7 năm 1914 và kết thúc tháng 11 năm 1918.
Bức tường Berlin sụp đổ năm nào?|1989|1991|1985|1979|Đêm 9 tháng 11 năm 1989, người dân bắt đầu qua lại tự do và phá tường.
Cuộc Cách mạng Pháp bùng nổ năm nào?|1789|1776|1848|1815|Sự kiện phá ngục Bastille diễn ra ngày 14 tháng 7 năm 1789.
Christopher Columbus đặt chân đến châu Mỹ lần đầu năm nào?|1492|1498|1519|1453|Đoàn tàu của ông đến vùng biển Caribe tháng 10 năm 1492.
Tàu Titanic chìm năm nào?|1912|1905|1918|1923|Tàu đâm phải băng trôi trong chuyến đi đầu tiên, tháng 4 năm 1912.
Ở 25 °C, dung dịch trung tính có độ pH bằng bao nhiêu?|7|0|1|14|pH dưới 7 là axit, trên 7 là bazơ.
Kim loại nào dẫn điện tốt nhất ở nhiệt độ phòng?|Bạc|Đồng|Vàng|Nhôm|Bạc dẫn điện tốt hơn đồng một chút nhưng đắt hơn nhiều.
Nguyên tố nào chiếm khối lượng nhiều nhất trong vỏ Trái Đất?|Oxy|Silic|Sắt|Nhôm|Oxy chiếm khoảng 46%, silic khoảng 28%.
Bazơ nào có trong ARN nhưng thông thường không có trong ADN?|Uracil|Adenin|Guanin|Cytosin|ARN dùng uracil ở vị trí mà ADN dùng thymin.
Tế bào sinh dưỡng của người bình thường có bao nhiêu cặp nhiễm sắc thể?|23|22|46|24|Người có 46 nhiễm sắc thể, xếp thành 23 cặp.
Ai phát hiện ra penicillin năm 1928?|Alexander Fleming|Louis Pasteur|Robert Koch|Edward Jenner|Fleming nhận thấy nấm Penicillium ức chế vi khuẩn trong đĩa nuôi cấy.
Ai là người đầu tiên nhận hai giải Nobel?|Marie Curie|Albert Einstein|Linus Pauling|Niels Bohr|Marie Curie nhận giải Vật lý năm 1903 và giải Hóa học năm 1911.
Kênh đào Panama nối hai đại dương nào?|Đại Tây Dương và Thái Bình Dương|Ấn Độ Dương và Thái Bình Dương|Đại Tây Dương và Ấn Độ Dương|Bắc Băng Dương và Đại Tây Dương|Kênh mở năm 1914, giúp tàu không phải vòng qua Nam Mỹ.
Kênh đào Suez nối Biển Đỏ với vùng biển nào?|Địa Trung Hải|Biển Đen|Biển Caspi|Vịnh Ba Tư|Kênh Suez ở Ai Cập rút ngắn đường biển giữa châu Âu và châu Á.
Thủ đô của Thổ Nhĩ Kỳ là thành phố nào?|Ankara|Istanbul|Izmir|Antalya|Istanbul đông dân nhất nhưng thủ đô là Ankara từ năm 1923.
Thủ đô của New Zealand là thành phố nào?|Wellington|Auckland|Christchurch|Canberra|Auckland đông dân nhất; Canberra là thủ đô của Úc.
Hồ nào sâu nhất thế giới?|Hồ Baikal|Biển Chết|Hồ Victoria|Hồ Superior|Hồ Baikal ở Nga sâu khoảng 1.640 m.
Olympus Mons, ngọn núi lửa lớn nhất hệ Mặt Trời, nằm trên hành tinh nào?|Sao Hỏa|Sao Kim|Trái Đất|Sao Thủy|Olympus Mons cao khoảng 22 km so với vùng xung quanh.
Tiểu thuyết Tắt đèn là của nhà văn nào?|Ngô Tất Tố|Nam Cao|Nguyễn Công Hoan|Thạch Lam|Tác phẩm kể về chị Dậu trong mùa sưu thuế.
Truyện thơ Lục Vân Tiên là của tác giả nào?|Nguyễn Đình Chiểu|Nguyễn Du|Nguyễn Khuyến|Tú Xương|Nguyễn Đình Chiểu, còn gọi là cụ Đồ Chiểu, sáng tác truyện này ở thế kỷ 19.
Ai viết Chiến tranh và hòa bình?|Lev Tolstoy|Fyodor Dostoevsky|Anton Chekhov|Maxim Gorky|Tiểu thuyết lấy bối cảnh nước Nga thời chiến tranh với Napoléon.
Chương cuối bản giao hưởng nào của Beethoven có hợp xướng “Ngợi ca niềm vui”?|Số 9|Số 5|Số 3|Số 7|Beethoven hoàn thành bản giao hưởng số 9 năm 1824, khi gần như đã điếc hẳn.
Ai phát minh ra World Wide Web?|Tim Berners-Lee|Bill Gates|Steve Jobs|Vint Cerf|Tim Berners-Lee đề xuất Web năm 1989 khi làm việc tại CERN.
Cấu trúc dữ liệu nào lấy ra trước phần tử được thêm vào sau cùng?|Ngăn xếp|Hàng đợi|Cây nhị phân|Bảng băm|Ngăn xếp hoạt động theo kiểu vào sau ra trước (LIFO).
Khu đền tháp Mỹ Sơn là di sản của vương quốc nào?|Chăm Pa|Phù Nam|Khmer|Âu Lạc|Mỹ Sơn là khu đền thờ Ấn Độ giáo của người Chăm.
Ai là tác giả của cuốn Từ điển Việt – Bồ – La in năm 1651?|Alexandre de Rhodes|Pigneau de Béhaine|Trương Vĩnh Ký|Francisco de Pina|Cuốn từ điển in tại Rome, là mốc quan trọng của chữ Quốc ngữ.
Thiên hà lớn nào gần Dải Ngân Hà nhất?|Tiên Nữ (Andromeda)|Tam Giác (Triangulum)|Xoáy Nước (Whirlpool)|Mắt Đen (Black Eye)|Thiên hà Tiên Nữ cách chúng ta khoảng 2,5 triệu năm ánh sáng.
Dòng điện chạy qua điện trở 10 Ω đặt vào hiệu điện thế 5 V là bao nhiêu?|0,5 A|2 A|50 A|5 A|Định luật Ohm: I = U : R = 5 : 10 = 0,5 A.
Việt Nam trở thành thành viên chính thức của WTO năm nào?|2007|1995|2000|2015|Việt Nam chính thức là thành viên thứ 150 từ tháng 1 năm 2007.
`),
  EXPERT: parse(`
Quốc hiệu nước ta dưới triều Hồ Quý Ly là gì?|Đại Ngu|Đại Việt|Đại Nam|Đại Cồ Việt|“Ngu” ở đây mang nghĩa yên vui. Nhà Hồ tồn tại từ năm 1400 đến 1407.
Vị vua nào đổi quốc hiệu thành Đại Việt năm 1054?|Lý Thánh Tông|Lý Thái Tổ|Lý Nhân Tông|Trần Thái Tông|Lý Thánh Tông đổi quốc hiệu Đại Cồ Việt thành Đại Việt ngay khi lên ngôi.
Vị vua nào đổi quốc hiệu Việt Nam thành Đại Nam?|Minh Mạng|Gia Long|Thiệu Trị|Tự Đức|Minh Mạng ban hành quốc hiệu Đại Nam trong những năm 1838–1839.
Trận Rạch Gầm – Xoài Mút năm 1785 đánh tan quân nào?|Quân Xiêm|Quân Thanh|Quân Minh|Quân Pháp|Nguyễn Huệ đánh bại khoảng 5 vạn quân Xiêm trên sông Tiền.
Phong trào Đông Kinh Nghĩa Thục diễn ra năm nào?|1907|1885|1919|1930|Trường dạy theo lối mới ở Hà Nội, bị chính quyền Pháp đóng cửa sau chưa đầy một năm.
Ai lập ra nhà Mạc năm 1527?|Mạc Đăng Dung|Mạc Đĩnh Chi|Mạc Cửu|Mạc Đăng Doanh|Mạc Đăng Dung buộc vua Lê Cung Hoàng nhường ngôi.
Ai chủ biên bộ Đại Việt sử ký toàn thư thời Lê Thánh Tông?|Ngô Sĩ Liên|Lê Văn Hưu|Lê Quý Đôn|Phan Huy Chú|Lê Văn Hưu soạn Đại Việt sử ký trước đó, dưới thời Trần.
Danh y Hải Thượng Lãn Ông tên thật là gì?|Lê Hữu Trác|Tuệ Tĩnh|Phạm Ngọc Thạch|Chu Văn An|Lê Hữu Trác là tác giả bộ Hải Thượng y tông tâm lĩnh.
Hiệp ước nào năm 1884 xác lập quyền bảo hộ của Pháp trên toàn cõi Việt Nam?|Hiệp ước Patenôtre|Hiệp ước Nhâm Tuất|Hiệp ước Giáp Tuất|Hiệp định Genève|Hiệp ước Nhâm Tuất ký năm 1862, Giáp Tuất ký năm 1874.
Ai chứng minh hai định lý bất toàn năm 1931?|Kurt Gödel|David Hilbert|Bertrand Russell|John von Neumann|Gödel chỉ ra mọi hệ tiên đề đủ mạnh và nhất quán đều có mệnh đề không chứng minh được.
Giả thuyết Riemann nói về các không điểm của hàm nào?|Hàm zeta|Hàm gamma|Hàm mũ|Hàm Bessel|Giả thuyết cho rằng mọi không điểm không tầm thường đều có phần thực bằng 1/2.
Hạt nào được CERN công bố phát hiện năm 2012?|Hạt Higgs|Positron|Neutron|Quark top|Hạt Higgs liên quan đến cơ chế tạo khối lượng cho các hạt cơ bản.
Proton gồm các quark hóa trị nào?|Hai lên, một xuống|Một lên, hai xuống|Ba lên|Hai lạ, một lên|Neutron thì ngược lại: một quark lên và hai quark xuống.
Nguyên lý bất định trong cơ học lượng tử gắn với tên ai?|Werner Heisenberg|Erwin Schrödinger|Max Planck|Paul Dirac|Nguyên lý nói rằng không thể đo chính xác đồng thời vị trí và động lượng.
Độ không tuyệt đối bằng bao nhiêu độ C?|−273,15|−100|−459,67|−180|−273,15 °C bằng 0 K; −459,67 là giá trị theo độ F.
Bức ảnh hố đen đầu tiên, công bố năm 2019, chụp hố đen ở thiên hà nào?|Messier 87|Tiên Nữ|Dải Ngân Hà|Xoáy Nước|Kính thiên văn Chân trời sự kiện chụp hố đen ở tâm Messier 87, cách Trái Đất khoảng 55 triệu năm ánh sáng.
Ngôi sao nào gần Mặt Trời nhất?|Cận Tinh (Proxima Centauri)|Thiên Lang (Sirius)|Chức Nữ (Vega)|Bắc Cực (Polaris)|Cận Tinh cách Mặt Trời khoảng 4,24 năm ánh sáng.
Kim loại nào có nhiệt độ nóng chảy cao nhất?|Vonfram|Titan|Bạch kim|Sắt|Vonfram nóng chảy ở khoảng 3.422 °C nên từng dùng làm dây tóc bóng đèn.
Quy trình Haber – Bosch dùng để sản xuất chất nào?|Amoniac|Axit sunfuric|Nhôm|Xi măng|Quy trình kết hợp nitơ với hydro, là nền tảng của phân đạm công nghiệp.
Kỹ thuật PCR dùng để làm gì?|Nhân bản một đoạn ADN|Đo nồng độ glucose|Tách protein khỏi máu|Chụp ảnh tế bào sống|PCR lặp lại các chu kỳ nhiệt để tạo ra hàng triệu bản sao ADN.
Hội chứng Down thường do thừa nhiễm sắc thể số mấy?|21|13|18|23|Trường hợp phổ biến nhất là có ba nhiễm sắc thể số 21.
Chu trình Calvin trong quang hợp diễn ra ở đâu?|Chất nền lục lạp|Màng thylakoid|Ti thể|Nhân tế bào|Pha sáng ở màng thylakoid, còn chu trình Calvin cố định CO₂ ở chất nền.
Đại Hiến chương (Magna Carta) của nước Anh ra đời năm nào?|1215|1066|1492|1689|Vua John buộc phải chấp nhận hiến chương trước các nam tước nổi dậy.
Thành Constantinople thất thủ trước quân Ottoman năm nào?|1453|1204|1492|1529|Sự kiện này chấm dứt Đế quốc Đông La Mã.
Napoléon bại trận ở Waterloo năm nào?|1815|1805|1812|1821|Sau trận này, Napoléon bị đày ra đảo Saint Helena và mất năm 1821.
Ai viết Trăm năm cô đơn?|Gabriel García Márquez|Mario Vargas Llosa|Jorge Luis Borges|Pablo Neruda|Nhà văn Colombia này nhận giải Nobel Văn học năm 1982.
Tìm kiếm nhị phân trên mảng đã sắp xếp n phần tử có độ phức tạp nào?|O(log n)|O(n)|O(n log n)|O(n²)|Mỗi bước loại được một nửa số phần tử còn lại.
Thuật toán Dijkstra giải bài toán nào?|Đường đi ngắn nhất|Sắp xếp mảng|Nén dữ liệu|Mã hóa khóa công khai|Thuật toán tìm đường ngắn nhất từ một đỉnh khi trọng số các cạnh không âm.
Hòa ước nào năm 1648 kết thúc Chiến tranh Ba Mươi Năm ở châu Âu?|Hòa ước Westphalia|Hòa ước Versailles|Hòa ước Utrecht|Hòa ước Tordesillas|Hòa ước Westphalia thường được xem là mốc của hệ thống các quốc gia có chủ quyền.
Đồng vị nào dùng để xác định tuổi của mẫu vật hữu cơ cổ?|Cacbon-14|Urani-235|Coban-60|Iốt-131|Cacbon-14 có chu kỳ bán rã khoảng 5.730 năm.
`),
};
