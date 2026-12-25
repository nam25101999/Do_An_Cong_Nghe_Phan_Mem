// Ngân hàng câu hỏi gốc: 120 câu viết tay ở đây, cộng với more-questions.ts, extra-questions.ts và knowledge-questions.ts, challenge-questions.ts.
// Mỗi câu: [đề bài, [ĐÁP ÁN ĐÚNG, sai, sai, sai], giải thích, hình?]. Lệnh seed tự đổi vị trí đáp án đúng.
import type { Difficulty } from '../src/generated/prisma/client.js';
import { CHALLENGE } from './challenge-questions.js';
import { EXTRA } from './extra-questions.js';
import { MORE } from './more-questions.js';

export type Row = [text: string, options: [string, string, string, string], explanation: string, figure?: string, memorizeMs?: number];
interface Bank { slug: string; name: string; description: string; icon: string; EASY: Row[]; MEDIUM: Row[]; HARD: Row[]; EXPERT: Row[] }

const BASE: Bank[] = [
  { slug: 'iq', name: 'IQ', description: 'Dãy số, quy luật và phép tương tự', icon: 'brain',
    EASY: [
      ['Số tiếp theo của dãy 2, 4, 6, 8, … là số nào?', ['10', '9', '12', '16'], 'Mỗi số lớn hơn số trước 2 đơn vị: 8 + 2 = 10.'],
      ['“Chim” đi với “bay” giống như “cá” đi với từ nào?', ['Bơi', 'Chạy', 'Bò', 'Nhảy'], 'Quan hệ là loài vật và cách di chuyển: chim bay, cá bơi.'],
      ['Số tiếp theo của dãy 5, 10, 15, 20, … là số nào?', ['25', '22', '30', '24'], 'Dãy tăng đều 5 đơn vị: 20 + 5 = 25.'],
      ['Từ nào khác loại với các từ còn lại?', ['Cà rốt', 'Táo', 'Cam', 'Chuối'], 'Cà rốt là rau củ, ba từ còn lại là trái cây.'],
      ['Theo bảng chữ cái tiếng Anh, chữ tiếp theo của A, C, E, G, … là chữ nào?', ['I', 'H', 'J', 'K'], 'Cứ cách một chữ lại lấy một chữ: G, bỏ H, đến I.'],
      ['“Nóng” trái nghĩa với “lạnh” giống như “cao” trái nghĩa với từ nào?', ['Thấp', 'Dài', 'Rộng', 'To'], 'Hai từ trong mỗi cặp trái nghĩa nhau: cao và thấp.'],
    ],
    MEDIUM: [
      ['Số tiếp theo của dãy 1, 1, 2, 3, 5, 8, … là số nào?', ['13', '11', '12', '16'], 'Dãy Fibonacci: mỗi số bằng tổng hai số liền trước, 5 + 8 = 13.'],
      ['Số tiếp theo của dãy 3, 6, 12, 24, … là số nào?', ['48', '36', '30', '42'], 'Mỗi số gấp đôi số trước: 24 × 2 = 48.'],
      ['Số tiếp theo của dãy 1, 4, 9, 16, 25, … là số nào?', ['36', '30', '35', '49'], 'Đây là các số chính phương 1², 2², 3²…, số tiếp theo là 6² = 36.'],
      ['“Bác sĩ” đi với “bệnh viện” giống như “giáo viên” đi với từ nào?', ['Trường học', 'Học sinh', 'Sách vở', 'Bảng đen'], 'Quan hệ là nghề nghiệp và nơi làm việc.'],
      ['Theo bảng chữ cái tiếng Anh, chữ tiếp theo của B, D, G, K, … là chữ nào?', ['P', 'N', 'O', 'Q'], 'Khoảng cách tăng dần 2, 3, 4 rồi 5: K là chữ thứ 11, 11 + 5 = 16 là chữ P.'],
      ['Số nào khác loại trong các số 9, 16, 25, 32?', ['32', '9', '16', '25'], '9, 16 và 25 là số chính phương, còn 32 thì không.'],
    ],
    HARD: [
      ['Số tiếp theo của dãy 2, 6, 12, 20, 30, … là số nào?', ['42', '40', '36', '44'], 'Các số là 1×2, 2×3, 3×4, 4×5, 5×6, nên tiếp theo là 6×7 = 42.'],
      ['Số tiếp theo của dãy 1, 2, 6, 24, 120, … là số nào?', ['720', '600', '240', '840'], 'Nhân lần lượt với 2, 3, 4, 5 rồi 6: 120 × 6 = 720.'],
      ['Số tiếp theo của dãy 2, 3, 5, 7, 11, 13, … là số nào?', ['17', '15', '16', '19'], 'Đây là dãy số nguyên tố; số nguyên tố kế tiếp sau 13 là 17.'],
      ['Số tiếp theo của dãy 7, 10, 8, 11, 9, 12, … là số nào?', ['10', '13', '15', '11'], 'Quy luật xen kẽ cộng 3 rồi trừ 2: 12 − 2 = 10.'],
      ['Nếu MEO được mã hóa thành NFP thì CHO được mã hóa thành gì?', ['DIP', 'DIQ', 'BGN', 'EJQ'], 'Mỗi chữ được thay bằng chữ kế tiếp trong bảng chữ cái tiếng Anh: C→D, H→I, O→P.'],
      ['Số tiếp theo của dãy 4, 9, 19, 39, … là số nào?', ['79', '59', '69', '78'], 'Mỗi số bằng số trước nhân 2 rồi cộng 1: 39 × 2 + 1 = 79.'],
    ],
    EXPERT: [
      ['Số tiếp theo của dãy 1, 11, 21, 1211, 111221, … là số nào?', ['312211', '122211', '311221', '212111'], 'Mỗi số mô tả số trước: 111221 gồm ba số 1, hai số 2, một số 1, viết thành 31 22 11.'],
      ['Số tiếp theo của dãy 3, 5, 9, 17, 33, … là số nào?', ['65', '49', '57', '66'], 'Khoảng cách gấp đôi mỗi lần: 2, 4, 8, 16, 32. Vậy 33 + 32 = 65.'],
      ['Số tiếp theo của dãy 2, 5, 14, 41, … là số nào?', ['122', '123', '82', '95'], 'Mỗi số bằng số trước nhân 3 rồi trừ 1: 41 × 3 − 1 = 122.'],
      ['Số còn thiếu trong dãy 1, 8, 27, 64, ?, 216 là số nào?', ['125', '100', '128', '144'], 'Đây là các số lập phương 1³ đến 6³, số còn thiếu là 5³ = 125.'],
      ['Số tiếp theo của dãy 0, 1, 1, 2, 4, 7, 13, … là số nào?', ['24', '20', '21', '26'], 'Từ số thứ tư, mỗi số bằng tổng ba số liền trước: 4 + 7 + 13 = 24.'],
      ['Số tiếp theo của dãy 6, 13, 28, 59, … là số nào?', ['122', '118', '120', '119'], 'Nhân 2 rồi cộng lần lượt 1, 2, 3, 4: 59 × 2 + 4 = 122.'],
    ] },
  { slug: 'logic', name: 'Logic', description: 'Suy luận, lập luận và câu đố', icon: 'puzzle',
    EASY: [
      ['Mọi con mèo đều thích cá. Mimi là một con mèo. Kết luận nào đúng?', ['Mimi thích cá', 'Mimi ghét cá', 'Mimi không phải mèo', 'Không kết luận được'], 'Điều đúng với mọi con mèo thì cũng đúng với Mimi.'],
      ['An cao hơn Bình, Bình cao hơn Chi. Ai thấp nhất?', ['Chi', 'An', 'Bình', 'Không xác định được'], 'Thứ tự từ cao xuống thấp là An, Bình, Chi.'],
      ['Hôm nay là thứ Ba. Hai ngày nữa là thứ mấy?', ['Thứ Năm', 'Thứ Tư', 'Thứ Sáu', 'Chủ nhật'], 'Sau thứ Ba là thứ Tư, rồi đến thứ Năm.'],
      ['Nếu trời mưa thì sân ướt. Trời đang mưa. Điều nào chắc chắn đúng?', ['Sân ướt', 'Sân khô', 'Trời sắp tạnh', 'Không có ai ở sân'], 'Điều kiện “trời mưa” đã xảy ra nên kết quả “sân ướt” phải đúng.'],
      ['Bố của bố mình thì mình gọi là gì?', ['Ông nội', 'Ông ngoại', 'Bác', 'Chú'], 'Bố của bố là ông nội; bố của mẹ mới là ông ngoại.'],
      ['Hộp đỏ nằm trên hộp xanh, hộp xanh nằm trên hộp vàng. Hộp nào ở dưới cùng?', ['Hộp vàng', 'Hộp đỏ', 'Hộp xanh', 'Không xác định được'], 'Từ trên xuống là đỏ, xanh, vàng.'],
    ],
    MEDIUM: [
      ['Trong cuộc chạy đua, bạn vượt qua người đang đứng thứ hai. Bạn đang đứng thứ mấy?', ['Thứ hai', 'Thứ nhất', 'Thứ ba', 'Không xác định được'], 'Bạn thay vào vị trí của người vừa bị vượt, tức là thứ hai.'],
      ['Một nhà có 4 anh em trai, mỗi người đều có một em gái. Nhà đó có ít nhất bao nhiêu người con?', ['5', '8', '4', '6'], 'Bốn anh em trai có thể có chung một em gái: 4 + 1 = 5.'],
      ['Nếu trời mưa thì sân ướt. Sân không ướt. Điều nào chắc chắn đúng?', ['Trời không mưa', 'Trời đang mưa', 'Có người lau sân', 'Không kết luận được'], 'Nếu trời mưa thì sân đã ướt. Sân không ướt nên trời không mưa.'],
      ['Ốc sên leo cột cao 10 m: ban ngày leo 3 m, ban đêm tụt 2 m. Ngày thứ mấy ốc lên tới đỉnh?', ['Ngày thứ 8', 'Ngày thứ 10', 'Ngày thứ 7', 'Ngày thứ 9'], 'Sau 7 ngày đêm ốc ở độ cao 7 m. Ngày thứ 8 leo thêm 3 m là tới đỉnh.'],
      ['Trong một năm có bao nhiêu tháng có ngày 28?', ['12 tháng', '1 tháng', '11 tháng', '6 tháng'], 'Tháng nào cũng có ngày 28, tháng Hai chỉ đặc biệt vì thường kết thúc ở ngày đó.'],
      ['Năm người gặp nhau, mỗi cặp bắt tay đúng một lần. Có tất cả bao nhiêu cái bắt tay?', ['10', '20', '25', '5'], 'Số cặp là 5 × 4 : 2 = 10.'],
    ],
    HARD: [
      ['Có 9 đồng xu giống hệt nhau nhưng một đồng nhẹ hơn. Dùng cân đĩa, cần ít nhất mấy lần cân để chắc chắn tìm ra?', ['2 lần', '3 lần', '4 lần', '1 lần'], 'Chia ba nhóm 3 đồng, cân hai nhóm để biết nhóm nhẹ. Lần hai cân hai đồng trong nhóm đó.'],
      ['5 máy làm 5 sản phẩm hết 5 phút. 100 máy làm 100 sản phẩm hết bao lâu?', ['5 phút', '100 phút', '20 phút', '1 phút'], 'Mỗi máy làm một sản phẩm hết 5 phút, 100 máy chạy cùng lúc nên vẫn là 5 phút.'],
      ['Ngăn kéo tối có 10 chiếc tất đen và 10 chiếc tất trắng. Cần lấy ít nhất mấy chiếc để chắc chắn có một đôi cùng màu?', ['3 chiếc', '2 chiếc', '11 chiếc', '10 chiếc'], 'Chỉ có hai màu, nên trong ba chiếc luôn có hai chiếc cùng màu.'],
      ['Mỗi người hoặc luôn nói thật hoặc luôn nói dối. A nói: “B nói dối”. B nói: “Cả hai chúng tôi đều nói thật”. Ai nói thật?', ['Chỉ A', 'Chỉ B', 'Cả hai', 'Không ai'], 'Nếu B nói thật thì A cũng nói thật, nhưng A lại bảo B nói dối: mâu thuẫn. Vậy B nói dối và A nói thật.'],
      ['Diện tích bèo trong hồ mỗi ngày tăng gấp đôi và phủ kín hồ vào ngày thứ 30. Ngày nào bèo phủ đúng nửa hồ?', ['Ngày thứ 29', 'Ngày thứ 15', 'Ngày thứ 25', 'Ngày thứ 28'], 'Hôm sau gấp đôi hôm trước, nên ngay trước ngày phủ kín bèo phủ nửa hồ.'],
      ['Một số học sinh thích bóng đá. Ai thích bóng đá cũng thích thể thao. Điều nào chắc chắn đúng?', ['Một số học sinh thích thể thao', 'Mọi học sinh đều thích thể thao', 'Không học sinh nào thích thể thao', 'Ai thích thể thao cũng thích bóng đá'], 'Những học sinh thích bóng đá chắc chắn thích thể thao; các học sinh khác thì chưa biết.'],
    ],
    EXPERT: [
      ['Ba hộp dán nhãn “Táo”, “Cam”, “Táo và cam”, nhãn nào cũng dán sai. Lấy một quả từ hộp nào để suy ra cả ba?', ['Hộp “Táo và cam”', 'Hộp “Táo”', 'Hộp “Cam”', 'Hộp nào cũng được'], 'Hộp “Táo và cam” dán sai nên chỉ chứa một loại. Biết loại đó là suy ra được hai hộp còn lại.'],
      ['Bốn người qua cầu mất 1, 2, 5, 10 phút. Mỗi lượt tối đa hai người, chỉ có một đèn và phải mang theo. Nhanh nhất mất bao lâu?', ['17 phút', '19 phút', '18 phút', '21 phút'], '1 và 2 sang (2), 1 về (1), 5 và 10 sang (10), 2 về (2), 1 và 2 sang (2): tổng 17 phút.'],
      ['100 cánh cửa đang đóng. Lần lượt người thứ k (từ 1 đến 100) đảo trạng thái các cửa chia hết cho k. Cuối cùng có mấy cửa mở?', ['10', '50', '25', '1'], 'Cửa được mở khi số của nó có số ước lẻ, tức là số chính phương. Từ 1 đến 100 có 10 số như vậy.'],
      ['Trên đảo chỉ có người luôn nói thật và người luôn nói dối. Bạn hỏi một người bất kỳ: “Bạn là người nói dối phải không?”. Họ trả lời thế nào?', ['Luôn là “Không”', 'Luôn là “Phải”', 'Tùy từng người', 'Không ai trả lời được'], 'Người nói thật đáp “Không”. Người nói dối phải nói sai sự thật nên cũng đáp “Không”.'],
      ['Cần ít nhất bao nhiêu người để chắc chắn có 3 người sinh cùng một tháng?', ['25', '24', '36', '13'], 'Với 24 người, mỗi tháng có thể có đúng 2 người. Người thứ 25 buộc một tháng có 3 người.'],
      ['Giải đấu loại trực tiếp có 64 người, không có trận hòa. Cần bao nhiêu trận để tìm ra nhà vô địch?', ['63', '64', '32', '128'], 'Mỗi trận loại đúng một người, cần loại 63 người.'],
    ] },
  { slug: 'toan', name: 'Toán học', description: 'Tính nhanh, hình học và xác suất', icon: 'calculator',
    EASY: [
      ['7 × 8 bằng bao nhiêu?', ['56', '54', '48', '63'], '7 × 8 = 56.'],
      ['45 + 37 bằng bao nhiêu?', ['82', '72', '83', '81'], '45 + 37 = 45 + 35 + 2 = 82.'],
      ['100 − 46 bằng bao nhiêu?', ['54', '64', '56', '44'], '100 − 46 = 54.'],
      ['Một nửa của 90 là bao nhiêu?', ['45', '40', '50', '35'], '90 : 2 = 45.'],
      ['Hình lục giác có bao nhiêu cạnh?', ['6', '5', '7', '8'], '“Lục” nghĩa là sáu: hình lục giác có 6 cạnh.'],
      ['1 giờ 15 phút bằng bao nhiêu phút?', ['75 phút', '65 phút', '115 phút', '85 phút'], '1 giờ là 60 phút: 60 + 15 = 75.'],
    ],
    MEDIUM: [
      ['15% của 200 là bao nhiêu?', ['30', '15', '35', '25'], '200 × 15 : 100 = 30.'],
      ['2³ + 3² bằng bao nhiêu?', ['17', '12', '15', '13'], '2³ = 8 và 3² = 9, tổng là 17.'],
      ['Hình chữ nhật dài 12 cm, rộng 5 cm có chu vi bao nhiêu?', ['34 cm', '60 cm', '17 cm', '29 cm'], 'Chu vi = 2 × (12 + 5) = 34 cm.'],
      ['Tìm x biết 3x − 5 = 16.', ['7', '6', '8', '11'], '3x = 21 nên x = 7.'],
      ['Trung bình cộng của 8, 12 và 19 là bao nhiêu?', ['13', '12', '14', '39'], '(8 + 12 + 19) : 3 = 39 : 3 = 13.'],
      ['48 : 6 + 2 × 5 bằng bao nhiêu?', ['18', '50', '30', '16'], 'Nhân chia trước, cộng sau: 8 + 10 = 18.'],
    ],
    HARD: [
      ['Tổng các số tự nhiên từ 1 đến 50 là bao nhiêu?', ['1275', '1250', '1225', '2550'], 'Công thức n(n + 1) : 2 = 50 × 51 : 2 = 1275.'],
      ['Ước chung lớn nhất của 84 và 126 là bao nhiêu?', ['42', '21', '14', '28'], '84 = 42 × 2 và 126 = 42 × 3, mà 2 và 3 nguyên tố cùng nhau.'],
      ['Một món hàng giảm giá 20% rồi lại tăng 20%. So với giá ban đầu thì thế nào?', ['Giảm 4%', 'Không đổi', 'Tăng 4%', 'Giảm 2%'], '0,8 × 1,2 = 0,96 nên giá còn 96% ban đầu.'],
      ['Tam giác vuông có hai cạnh góc vuông dài 9 và 12. Cạnh huyền dài bao nhiêu?', ['15', '21', '13', '18'], '9² + 12² = 81 + 144 = 225 = 15².'],
      ['Gieo hai con xúc xắc cân đối. Xác suất để tổng số chấm bằng 7 là bao nhiêu?', ['1/6', '1/7', '1/12', '7/36'], 'Có 6 cách ra tổng 7 trong 36 khả năng: 6/36 = 1/6.'],
      ['Chữ số tận cùng của 7²⁰²⁶ là chữ số nào?', ['9', '7', '3', '1'], 'Chữ số tận cùng lặp theo chu kỳ 7, 9, 3, 1. Vì 2026 chia 4 dư 2 nên là 9.'],
    ],
    EXPERT: [
      ['Có bao nhiêu cách sắp xếp khác nhau các chữ cái của từ BANANA?', ['60', '720', '120', '90'], '6! : (3! × 2!) = 720 : 12 = 60, vì có ba chữ A và hai chữ N.'],
      ['Từ 1 đến 100 có bao nhiêu số chia hết cho 3 hoặc 5?', ['47', '53', '46', '50'], '33 số chia hết cho 3, 20 số chia hết cho 5, trừ 6 số chia hết cho cả hai: 47.'],
      ['log₂32 + log₃81 bằng bao nhiêu?', ['9', '8', '20', '7'], '2⁵ = 32 và 3⁴ = 81, nên tổng là 5 + 4 = 9.'],
      ['Biết x + 1/x = 3. Giá trị của x² + 1/x² là bao nhiêu?', ['7', '9', '11', '6'], 'Bình phương hai vế: x² + 2 + 1/x² = 9, suy ra kết quả là 7.'],
      ['Đi từ A đến B với tốc độ 40 km/h rồi về với tốc độ 60 km/h trên cùng quãng đường. Tốc độ trung bình cả đi lẫn về là bao nhiêu?', ['48 km/h', '50 km/h', '52 km/h', '45 km/h'], '2 × 40 × 60 : (40 + 60) = 48 km/h, vì lúc đi chậm mất nhiều thời gian hơn.'],
      ['Đa giác lồi 12 cạnh có bao nhiêu đường chéo?', ['54', '66', '60', '48'], 'n(n − 3) : 2 = 12 × 9 : 2 = 54.'],
    ] },
  { slug: 'thi-giac', name: 'Thị giác', description: 'Hình mẫu, không gian và quan sát', icon: 'eye',
    EASY: [
      ['Dãy hình lặp lại đều đặn. Hình nào thay cho dấu hỏi?', ['■', '●', '▲', '★'], 'Hình tròn và hình vuông xen kẽ, sau hình tròn là hình vuông.', '● ■ ● ■ ● ?'],
      ['Có bao nhiêu ngôi sao trong hình?', ['5', '4', '6', '9'], 'Hàng trên 2, hàng giữa 1, hàng dưới 2: tổng là 5.', '★ ● ★ / ● ★ ● / ★ ● ★'],
      ['Trong hình có một tam giác quay khác hướng. Nó nằm ở đâu?', ['Chính giữa', 'Góc trên bên trái', 'Góc dưới bên phải', 'Giữa hàng dưới'], 'Tam giác ở ô chính giữa quay xuống, các tam giác khác quay lên.', '▲ ▲ ▲ / ▲ ▼ ▲ / ▲ ▲ ▲'],
      ['Mũi tên quay theo chiều kim đồng hồ, mỗi bước một phần tư vòng. Mũi tên tiếp theo là gì?', ['←', '↑', '→', '↓'], 'Lên, phải, xuống, rồi đến trái.', '↑ → ↓ ?'],
      ['Số chấm tăng đều qua từng ô. Ô cuối có mấy chấm?', ['4 chấm', '3 chấm', '5 chấm', '6 chấm'], 'Mỗi ô nhiều hơn ô trước một chấm: 1, 2, 3 rồi 4.', '● ●● ●●● ?'],
      ['Hai hàng giống hệt nhau. Hình nào còn thiếu?', ['●', '★', '◆', '■'], 'Hàng trên có hình tròn ở giữa nên hàng dưới cũng vậy.', '◆ ● ★ / ◆ ? ★'],
    ],
    MEDIUM: [
      ['Mỗi hàng và mỗi cột đều có đủ ba hình khác nhau. Hình nào thay cho dấu hỏi?', ['■', '●', '▲', '◆'], 'Hàng cuối đã có tam giác và hình tròn, còn thiếu hình vuông.', '● ■ ▲ / ■ ▲ ● / ▲ ● ?'],
      ['Mỗi hình đặc đi kèm hình rỗng cùng loại. Hình nào thay cho dấu hỏi?', ['△', '▲', '○', '◇'], 'Sau tam giác đặc là tam giác rỗng.', '● ○ ■ □ ▲ ?'],
      ['Nhóm ba hình dưới đây cứ lặp lại mãi. Hình thứ 10 là hình nào?', ['●', '▲', '■', '★'], '10 chia 3 dư 1 nên hình thứ 10 giống hình đầu tiên.', '● ▲ ■ ● ▲ ■'],
      ['Một lưới ô vuông 3 × 3 có tất cả bao nhiêu hình vuông lớn nhỏ?', ['14', '9', '10', '13'], '9 ô nhỏ, 4 hình vuông 2 × 2 và 1 hình vuông 3 × 3: tổng là 14.'],
      ['Ba hàng cùng một quy luật. Số nào thay cho dấu hỏi?', ['17', '15', '16', '18'], 'Số cuối mỗi hàng bằng tổng hai số đầu: 8 + 9 = 17.', '3 4 7 / 5 6 11 / 8 9 ?'],
      ['Mũi tên quay ngược chiều kim đồng hồ, mỗi bước một phần tư vòng. Mũi tên tiếp theo là gì?', ['↓', '→', '↑', '←'], 'Phải, lên, trái, rồi đến xuống.', '→ ↑ ← ?'],
    ],
    HARD: [
      ['Mỗi hình ứng với một số. Ngôi sao bằng bao nhiêu?', ['6', '5', '4', '3'], 'Hình tròn là 5, hình vuông là 8 − 5 = 3, ngôi sao là 9 − 3 = 6.', '● + ● = 10 / ● + ■ = 8 / ■ + ★ = 9'],
      ['Mỗi hình ứng với một số nguyên dương. Hình tròn bằng bao nhiêu?', ['5', '7', '4', '9'], 'Tam giác là 4, hình thoi là 11 − 4 = 7, hình tròn là 7 − 2 = 5.', '▲ × ▲ = 16 / ▲ + ◆ = 11 / ◆ − ● = 2'],
      ['Đồng hồ kim chỉ đúng 3 giờ. Nhìn qua gương, nó trông giống mấy giờ?', ['9 giờ', '3 giờ', '6 giờ', '12 giờ'], 'Gương đảo trái phải: kim giờ chỉ số 3 trông như chỉ số 9, kim phút vẫn ở số 12.'],
      ['Khối lập phương có bao nhiêu cạnh?', ['12', '6', '8', '10'], 'Mặt trên 4 cạnh, mặt dưới 4 cạnh và 4 cạnh đứng: 12.'],
      ['Các hình giống nhau nằm theo đường chéo. Hình nào thay cho dấu hỏi?', ['★', '●', '■', '▲'], 'Đường chéo chính gồm toàn ngôi sao.', '★ ● ■ / ■ ★ ● / ● ■ ?'],
      ['Khối lập phương 3 × 3 × 3 được sơn mặt ngoài rồi cắt thành 27 khối nhỏ. Bao nhiêu khối nhỏ có đúng ba mặt được sơn?', ['8', '12', '6', '4'], 'Chỉ các khối ở 8 góc có ba mặt lộ ra ngoài.'],
    ],
    EXPERT: [
      ['Khối lập phương 3 × 3 × 3 được sơn mặt ngoài rồi cắt thành 27 khối nhỏ. Bao nhiêu khối nhỏ có đúng hai mặt được sơn?', ['12', '8', '6', '24'], 'Mỗi cạnh trong 12 cạnh có một khối nằm giữa, khối đó có đúng hai mặt sơn.'],
      ['Bàn cờ 8 × 8 có tất cả bao nhiêu hình vuông lớn nhỏ?', ['204', '64', '65', '128'], 'Tổng 1² + 2² + … + 8² = 204.'],
      ['Ba hàng cùng một quy luật. Số nào thay cho dấu hỏi ở hàng cuối?', ['42', '13', '36', '48'], 'Số ở giữa bằng tích hai số bên cạnh: 7 × 6 = 42.', '2 6 3 / 4 20 5 / 7 ? 6'],
      ['Gấp đôi một tờ giấy ba lần rồi bấm một lỗ xuyên qua mọi lớp. Mở ra có bao nhiêu lỗ?', ['8', '6', '4', '3'], 'Gấp ba lần tạo 2 × 2 × 2 = 8 lớp giấy, mỗi lớp có một lỗ.'],
      ['Mỗi hình ứng với một số. Hình vuông bằng bao nhiêu?', ['4', '5', '6', '3'], 'Tam giác là 15 − 9 = 6, nên hình vuông là 10 − 6 = 4.', '● + ■ + ▲ = 15 / ● + ■ = 9 / ■ + ▲ = 10'],
      ['Mũi tên quay theo chiều kim đồng hồ lần lượt 45°, 90° rồi 135°. Mũi tên tiếp theo là gì?', ['←', '→', '↓', '↙'], 'Mũi tên đã quay tổng cộng 45° + 90° = 135°. Quay thêm 135° thành 270°, tức là chỉ sang trái.', '↑ ↗ ↘ ?'],
    ] },
  { slug: 'kien-thuc', name: 'Kiến thức', description: 'Khoa học, lịch sử, địa lý và văn hóa', icon: 'book',
    EASY: [
      ['Thủ đô của Việt Nam là thành phố nào?', ['Hà Nội', 'Huế', 'Đà Nẵng', 'Thành phố Hồ Chí Minh'], 'Hà Nội là thủ đô của Việt Nam.'],
      ['Hành tinh nào gần Mặt Trời nhất?', ['Sao Thủy', 'Sao Kim', 'Trái Đất', 'Sao Hỏa'], 'Thứ tự từ Mặt Trời ra là Sao Thủy, Sao Kim, Trái Đất, Sao Hỏa.'],
      ['Một năm nhuận có bao nhiêu ngày?', ['366', '365', '364', '360'], 'Năm nhuận có thêm ngày 29 tháng 2.'],
      ['Loài thú nào có khả năng bay thực sự?', ['Dơi', 'Sóc bay', 'Chim cánh cụt', 'Cá voi'], 'Dơi là loài thú duy nhất biết vỗ cánh bay; sóc bay chỉ lượn.'],
      ['Ở áp suất thường, nước tinh khiết đóng băng ở bao nhiêu độ C?', ['0', '100', '4', '−10'], 'Nước tinh khiết đóng băng ở 0 °C và sôi ở 100 °C.'],
      ['Ai là tác giả của Truyện Kiều?', ['Nguyễn Du', 'Nguyễn Trãi', 'Hồ Xuân Hương', 'Nguyễn Đình Chiểu'], 'Truyện Kiều, còn gọi là Đoạn trường tân thanh, do Nguyễn Du viết.'],
    ],
    MEDIUM: [
      ['Đỉnh núi nào cao nhất Việt Nam?', ['Fansipan', 'Bạch Mã', 'Bà Đen', 'Langbiang'], 'Fansipan thuộc dãy Hoàng Liên Sơn, cao 3.147,3 m theo số đo công bố năm 2019.'],
      ['Ký hiệu hóa học của vàng là gì?', ['Au', 'Ag', 'Fe', 'Cu'], 'Au bắt nguồn từ tên Latinh “aurum”. Ag là bạc.'],
      ['Chiến thắng Điện Biên Phủ diễn ra năm nào?', ['1954', '1945', '1975', '1968'], 'Chiến dịch Điện Biên Phủ kết thúc thắng lợi ngày 7 tháng 5 năm 1954.'],
      ['Đại dương nào lớn nhất thế giới?', ['Thái Bình Dương', 'Đại Tây Dương', 'Ấn Độ Dương', 'Bắc Băng Dương'], 'Thái Bình Dương chiếm khoảng một phần ba diện tích bề mặt Trái Đất.'],
      ['Hang động tự nhiên lớn nhất thế giới nằm ở Việt Nam tên là gì?', ['Sơn Đoòng', 'Phong Nha', 'Sửng Sốt', 'Thiên Đường'], 'Hang Sơn Đoòng trong Vườn quốc gia Phong Nha – Kẻ Bàng được ghi nhận là hang có thể tích lớn nhất thế giới.'],
      ['Khí nào chiếm tỉ lệ lớn nhất trong không khí?', ['Nitơ', 'Oxy', 'Cacbonic', 'Hydro'], 'Nitơ chiếm khoảng 78%, oxy khoảng 21%.'],
    ],
    HARD: [
      ['Lý Thái Tổ dời đô từ Hoa Lư ra Thăng Long năm nào?', ['1010', '938', '1054', '1226'], 'Năm 1010, vua ban Chiếu dời đô và đổi tên thành Đại La thành Thăng Long.'],
      ['Vịnh Hạ Long lần đầu được UNESCO công nhận là Di sản thiên nhiên thế giới năm nào?', ['1994', '2000', '1986', '2003'], 'Vịnh Hạ Long được công nhận năm 1994 và thêm giá trị địa chất năm 2000.'],
      ['Ai công bố bảng tuần hoàn các nguyên tố hóa học năm 1869?', ['Dmitri Mendeleev', 'Marie Curie', 'Antoine Lavoisier', 'Niels Bohr'], 'Mendeleev sắp xếp các nguyên tố và dự đoán được cả nguyên tố chưa tìm ra.'],
      ['Hành tinh nào nóng nhất hệ Mặt Trời?', ['Sao Kim', 'Sao Thủy', 'Sao Hỏa', 'Sao Mộc'], 'Khí quyển dày đặc CO₂ của Sao Kim giữ nhiệt, bề mặt nóng khoảng 460 °C.'],
      ['Thủ đô của Úc là thành phố nào?', ['Canberra', 'Sydney', 'Melbourne', 'Perth'], 'Canberra được chọn làm thủ đô như một giải pháp trung hòa giữa Sydney và Melbourne.'],
      ['Bào quan nào được gọi là “nhà máy năng lượng” của tế bào?', ['Ti thể', 'Ribôxôm', 'Nhân tế bào', 'Lục lạp'], 'Ti thể tạo ra phần lớn ATP, nguồn năng lượng cho tế bào.'],
    ],
    EXPERT: [
      ['Ngô Quyền đánh thắng quân Nam Hán trên sông Bạch Đằng năm nào?', ['938', '981', '1288', '968'], 'Trận Bạch Đằng năm 938 chấm dứt thời kỳ Bắc thuộc.'],
      ['Nguyên tố nào có số hiệu nguyên tử 26?', ['Sắt', 'Đồng', 'Kẽm', 'Niken'], 'Sắt (Fe) có 26 proton. Niken là 28, đồng 29, kẽm 30.'],
      ['Số Avogadro xấp xỉ bằng bao nhiêu?', ['6,022 × 10²³', '3,14 × 10⁸', '9,81 × 10²³', '6,626 × 10⁻³⁴'], 'Một mol chất chứa khoảng 6,022 × 10²³ hạt.'],
      ['Nhà toán học Việt Nam nào nhận Huy chương Fields năm 2010?', ['Ngô Bảo Châu', 'Hoàng Tụy', 'Lê Văn Thiêm', 'Vũ Hà Văn'], 'Giáo sư Ngô Bảo Châu được trao giải nhờ chứng minh Bổ đề cơ bản.'],
      ['Ánh sáng đi từ Mặt Trời đến Trái Đất mất khoảng bao lâu?', ['8 phút 20 giây', '8 giây', '1 giờ', '24 giờ'], 'Khoảng cách 150 triệu km chia cho 300.000 km/s được khoảng 500 giây.'],
      ['Phần lớn khí ozon bảo vệ Trái Đất nằm ở tầng khí quyển nào?', ['Tầng bình lưu', 'Tầng đối lưu', 'Tầng trung lưu', 'Tầng nhiệt'], 'Lớp ozon tập trung ở tầng bình lưu, độ cao khoảng 15 đến 35 km.'],
    ] },
];

const MEMORY: Bank = { slug: 'tri-nho', name: 'Trí nhớ', description: 'Xem hình vài giây, hình biến mất rồi trả lời', icon: 'memory', EASY: [], MEDIUM: [], HARD: [], EXPERT: [] };
export const BANK: Bank[] = [...BASE, MEMORY].map(c => {
  const more = MORE[c.slug], extra = EXTRA[c.slug], challenge = CHALLENGE[c.slug], seen = new Set<string>();
  // Câu sinh tự động có thể trùng đề với câu viết tay; giữ câu đầu tiên.
  const merge = (level: Difficulty) => [...c[level], ...(more?.[level] ?? []), ...(extra?.[level] ?? []), ...(challenge?.[level] ?? [])].filter(([text]) => !seen.has(text) && seen.add(text));
  return { ...c, EASY: merge('EASY'), MEDIUM: merge('MEDIUM'), HARD: merge('HARD'), EXPERT: merge('EXPERT') };
});

// [mã, tên, mô tả, biểu tượng, số liệu, mốc, thưởng XP]. Các số liệu có trong src/game/achievements.ts
export const ACHIEVEMENTS: [string, string, string, string, string, number, number][] = [
  ['first-game', 'Bước vào đấu trường', 'Hoàn thành ván chơi đầu tiên', 'swords', 'games', 1, 50],
  ['games-25', 'Khách quen', 'Hoàn thành 25 ván chơi', 'gamepad', 'games', 25, 200],
  ['games-100', 'Lão làng', 'Hoàn thành 100 ván chơi', 'medal', 'games', 100, 500],
  ['correct-50', 'Đầu óc nhanh nhạy', 'Trả lời đúng 50 câu', 'brain', 'correct', 50, 100],
  ['correct-500', 'Bách khoa toàn thư', 'Trả lời đúng 500 câu', 'book', 'correct', 500, 500],
  ['combo-5', 'Đang bốc cháy', 'Đúng liên tiếp 5 câu trong một ván', 'flame', 'combo', 5, 100],
  ['combo-10', 'Không thể cản phá', 'Đúng liên tiếp 10 câu trong một ván', 'zap', 'combo', 10, 300],
  ['perfect-1', 'Hoàn hảo', 'Đúng toàn bộ câu hỏi trong một ván chơi đơn hoặc thử thách ngày', 'star', 'perfect', 1, 200],
  ['daily-1', 'Đúng hẹn', 'Hoàn thành một thử thách ngày', 'calendar', 'daily', 1, 50],
  ['daily-30', 'Kỷ luật thép', 'Hoàn thành 30 thử thách ngày', 'calendar', 'daily', 30, 600],
  ['streak-3', 'Ba ngày liền', 'Chơi 3 ngày liên tiếp', 'flame', 'streak', 3, 100],
  ['streak-7', 'Trọn một tuần', 'Chơi 7 ngày liên tiếp', 'flame', 'streak', 7, 300],
  ['endless-10', 'Sống sót', 'Đúng 10 câu trong một ván sinh tồn', 'heart', 'endless', 10, 150],
  ['endless-25', 'Bất tử', 'Đúng 25 câu trong một ván sinh tồn', 'infinity', 'endless', 25, 500],
  ['wins-1', 'Chiến thắng đầu tiên', 'Thắng một trận xếp hạng 1v1', 'trophy', 'wins', 1, 100],
  ['wins-20', 'Sát thủ đấu trường', 'Thắng 20 trận xếp hạng 1v1', 'crown', 'wins', 20, 500],
  ['rating-1250', 'Hạng Vàng', 'Đạt 1250 điểm hạng', 'shield', 'rating', 1250, 300],
  ['level-10', 'Cao thủ trẻ', 'Đạt cấp 10', 'rocket', 'level', 10, 300],
];
