import LayoutLandingpage from "./LayoutLandingpage";

function Guide() {
  const steps = [
    {
      number: "01",
      title: "Tìm kiếm triển lãm hoặc tác phẩm nghệ thuật bạn quan tâm",
      description:
        "Bạn có thể tìm kiếm hoặc duyệt qua các triển lãm và tác phẩm nghệ thuật có sẵn trên nền tảng. Bạn có thể lọc theo tên nghệ sĩ, thể loại hoặc chủ đề.",
    },
    {
      number: "02",
      title: "Chọn trưng bày mỹ thuật ảo",
      description:
        "Nhấp vào triển lãm hoặc tác phẩm nghệ thuật mà bạn quan tâm để xem chi tiết.",
    },
    {
      number: "03",
      title: "Tương tác và điều khiển góc nhìn",
      description:
        "Bạn có thể điều hướng trong không gian triển lãm ảo 3D và tương tác với các tác phẩm nghệ thuật bằng chuột hoặc bàn phím (phím mũi tên) để thay đổi góc nhìn, phóng to, xoay và tìm thông tin.",
    },
    {
      number: "04",
      title: "Tham quan và khám phá",
      description:
        "Khám phá không gian triển lãm ảo 3D, di chuyển qua các phòng khác nhau, đọc thông tin và mô tả của các tác phẩm nghệ thuật, và thưởng thức các chi tiết và góc nhìn khác nhau.",
    },
    {
      number: "05",
      title: "Tương tác và chia sẻ",
      description:
        "Sau khi trải nghiệm các không gian triển lãm, bạn có thể cung cấp phản hồi và chia sẻ ý kiến của mình bằng các tính năng tương tác có sẵn.",
    },
    {
      number: "06",
      title: "Thực hiện các chức năng bổ sung",
      description:
        "Tùy thuộc vào nền tảng, bạn có thể có cơ hội cho các chức năng bổ sung như xem video giới thiệu hoặc liên hệ để mua tác phẩm nghệ thuật.",
    },
  ];

  const stepsForArtists = [
    {
      number: "01",
      title: "Chọn không gian trưng bày ảo",
      description:
        "Tìm kiếm và chọn một không gian trưng bày phù hợp với tác phẩm hoặc chủ đề mình có. Đăng nhập hoặc tạo tài khoản trên nền tảng này hoặc liên hệ trực tiếp với Ban tổ chức của Không gian mỹ thuật ảo.",
    },
    {
      number: "02",
      title: "Chuẩn bị hình ảnh và thông tin",
      description:
        "Chụp hoặc tạo hình ảnh chất lượng của tác phẩm nghệ thuật và thông tin chi tiết về triển lãm, bao gồm tên triển lãm, tác giả, mô tả, và thông tin liên hệ.",
    },
    {
      number: "03",
      title: "Tạo không gian triển lãm",
      description:
        "Sử dụng các công cụ và chức năng có sẵn trên nền tảng trưng bày ảo, tạo không gian triển lãm theo ý muốn. Bạn có thể thêm các phòng và bố cục khác nhau cho triển lãm của mình.",
    },
    {
      number: "04",
      title: "Tải lên hình ảnh và tác phẩm nghệ thuật",
      description:
        "Tải lên hình ảnh và tác phẩm nghệ thuật của bạn vào không gian triển lãm. Trong quá trình này, bạn sẽ được yêu cầu chọn vị trí và cách bố trí các tác phẩm nghệ thuật trong không gian ảo.",
    },
    {
      number: "05",
      title: "Thêm thông tin chi tiết",
      description:
        "Thêm thông tin chi tiết cho từng tác phẩm nghệ thuật, bao gồm tên tác phẩm, nghệ sĩ, ngày tạo, kỹ thuật, mô tả, và giá trị nếu nó đang được bán.",
    },
    {
      number: "06",
      title: "Tùy chỉnh và tương tác",
      description:
        "Sử dụng các công cụ và chức năng có sẵn trên nền tảng, tùy chỉnh không gian triển lãm và cách người xem tương tác với các tác phẩm. Bạn có thể thay đổi góc nhìn, zoom, hoặc thêm các biểu đồ và thông tin bổ sung.",
    },
    {
      number: "07",
      title: "Kiểm tra và xuất bản",
      description:
        "Trước khi đăng tải triển lãm, hãy kiểm tra kỹ lưỡng các tác phẩm, thông tin, và các tính năng tương tác để đảm bảo mọi thứ hoạt động một cách chính xác. Khi bạn đã hoàn tất, xuất bản triển lãm và chia sẻ liên kết để người khác có thể tham quan.",
    },
  ];

  return (
    <LayoutLandingpage>
      <div className="bg-gray-100 h-[5.2rem]">
        <div className="container_base ">
          <div className="flex items-center h-[5.2rem]">
            <h1 className="text-[1.6rem] uppercase">Hướng dẫn sử dụng</h1>
          </div>
        </div>
      </div>
      <div className="container_base my-8 pb-8">
      <div className="bg-white">
        <div className="container_base px-4">
          <h2 className="text-[2rem] text-[#222] uppercase my-[3rem] text-center">Đối với công chúng</h2>
          <div className="space-y-8">
            {steps.map((step, index) => (
              <div key={index} className="flex gap-6">
                <div className="flex-shrink-0">
                  <div className="w-[5rem] h-[5rem] rounded-full bg-[#f5f5f5] flex items-center justify-center">
                    <span className="text-[2.2rem] ">
                      {step.number}
                    </span>
                  </div>
                </div>
                <div className="flex-1">
                  <h3 className="text-[2rem] text-[#222] mb-3">
                    {step.title}
                  </h3>
                  <p className="text-[1.4rem] leading-[2rem] text-[#757474] mb-[1rem] ">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="container_base px-4">
          <h2 className="text-[2rem] text-[#222] uppercase my-[3rem] text-center">Đối với nghệ sĩ</h2>
          <div className="space-y-8">
            {stepsForArtists.map((step, index) => (
              <div key={index} className="flex gap-6">
                <div className="flex-shrink-0">
                  <div className="w-[5rem] h-[5rem] rounded-full bg-[#f5f5f5] flex items-center justify-center">
                    <span className="text-[2.2rem] ">
                      {step.number}
                    </span>
                  </div>
                </div>
                <div className="flex-1">
                  <h3 className="text-[2rem] text-[#222] mb-3">
                    {step.title}
                  </h3>
                  <p className="text-[1.4rem] leading-[2rem] text-[#757474] mb-[1rem] ">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      </div>
    </LayoutLandingpage>
  );
}

export default Guide;
