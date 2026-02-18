import LayoutLandingpage from "./LayoutLandingpage";

function About() {
  return (
      <>
        <div className="bg-gray-100 h-[5.2rem]">
          <div className="container_base ">
            <div className="flex items-center h-[5.2rem]">
              <h1 className="text-[1.6rem] uppercase">Giới thiệu</h1>
            </div>
          </div>
        </div>
        <div className="container_base my-8 pb-8">
          <p className="text-[1.4rem] leading-[2rem] text-[#757474] mb-[1rem]">
            Không gian trưng bày mỹ thuật trên nền tảng số đang trở thành xu hướng
            phát triển trong thế giới nghệ thuật hiện đại. Đây là một hình thức
            trưng bày nghệ thuật sử dụng công nghệ và mô phỏng không gian ảo để
            mang đến trải nghiệm độc đáo và tương tác cho người sử dụng.
          </p>
          <p className="text-[1.4rem] leading-[2rem] text-[#757474] mb-[1rem]">
            Trên thế giới đã có rất nhiều không gian trưng bày ảo nổi tiếng, như
            Gagosian Gallery và National Gallery of Art ở Mỹ, hay Tate Modern ở
            Anh. Ở Việt Nam hiện nay, không gian mỹ thuật ảo đang dần phát triển,
            phục vụ nhu cầu trưng bày, giới thiệu, quảng bá, lưu giữ tác phẩm mỹ
            thuật, tạo ra một sân chơi mới cho các nghệ sĩ, hay cung cấp không
            gian trưng bày ảo cho các nghệ sĩ và khách hàng gặp gỡ, giới thiệu và
            giao dịch về các tác phẩm mỹ thuật.
          </p>
          <p className="text-[1.4rem] leading-[2rem] text-[#757474] mb-[1rem]">
            Không gian triển lãm mỹ thuật trên nền tảng số có nhiều ưu điểm vượt
            trội và phù hợp với xu hướng phát triển chung của thế giới hiện nay:
          </p>

          <div className="grid grid-cols-2 gap-6">
            <div className="col-md-6">
              <p className="text-[1.4rem] leading-[2rem] text-[#757474] mb-[1rem]">
                <img
                  alt=""
                  src="https://vnfam.trienlamso.com/DataFiles/images/about/1.png"
                  className="w-full"
                />
              </p>
            </div>

            <div className="col-md-6 flex flex-col justify-center">
              <h4 className="text-[1.6rem] text-[#222]">1. Tiếp cận đa dạng hơn</h4>

              <p className="text-[1.4rem] leading-[2rem] text-[#757474] mb-[1rem]">
                Không gian triển lãm mỹ thuật ảo cho phép người sử dụng trải
                nghiệm các triển lãm và tác phẩm nghệ thuật từ mọi nơi trên thế
                giới. Điều này giúp thu hẹp khoảng cách về địa lý và thời gian,
                cho phép người xem tiếp cận với nghệ thuật một cách dễ dàng, thuận
                tiện.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className="col-md-6 flex flex-col justify-center">
              <h4 className="text-[1.6rem] text-[#222]">2. Tính tương tác và tham gia</h4>

              <p className="text-[1.4rem] leading-[2rem] text-[#757474] mb-[1rem]">
                Các không gian triển lãm mỹ thuật ảo thường cung cấp các phương
                tiện tương tác và tham gia độc đáo. Người sử dụng có thể tìm hiểu
                thêm về tác phẩm, gửi phản hồi, chia sẻ ý kiến với nghệ sĩ và cộng
                đồng nghệ thuật.
              </p>
            </div>

            <div className="col-md-6 flex flex-col justify-center">
              <p>
                <img
                  alt=""
                  src="https://vnfam.trienlamso.com/DataFiles/images/about/2.png"
                  className="w-full"
                />
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className="col-md-6 flex flex-col justify-center">
              <p className="text-[1.4rem] leading-[2rem] text-[#757474] mb-[1rem]">
                <img
                  alt=""
                  src="https://vnfam.trienlamso.com/DataFiles/images/about/3.png"
                  className="w-full"
                />
              </p>
            </div>

            <div className="col-md-6 flex flex-col justify-center">
              <h4 className="text-[1.6rem] text-[#222]">3. Tính tiện lợi và linh hoạt</h4>

              <p className="text-[1.4rem] leading-[2rem] text-[#757474] mb-[1rem]">
                Người sử dụng có thể truy cập các không gian triển lãm mỹ thuật ảo
                từ bất kỳ thiết bị nào có kết nối internet. Điều này mang lại tính
                tiện lợi và linh hoạt cho người sử dụng, cho phép họ khám phá,
                tham quan trong môi trường và thời gian tự chọn.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className="col-md-6 flex flex-col justify-center">
              <h4 className="text-[1.6rem] text-[#222]">4. Kỹ thuật tiên tiến</h4>

              <p className="text-[1.4rem] leading-[2rem] text-[#757474] mb-[1rem]">
                Kỹ thuật tiên tiến: Với sự phát triển của công nghệ ảo và 3D, các
                không gian triển lãm mỹ thuật ảo có thể tái tạo một cách chân thực
                không gian vật lý của một triển lãm nghệ thuật truyền thống. Các
                tính năng như điều khiển góc nhìn, phóng to, tương tác 3D mang lại
                trải nghiệm hấp dẫn và trực quan cho người sử dụng.
              </p>
            </div>

            <div className="col-md-6 flex flex-col justify-center">
              <p className="text-[1.4rem] leading-[2rem] text-[#757474] mb-[1rem]">
                <img
                  alt=""
                  src="https://vnfam.trienlamso.com/DataFiles/images/about/3.png"
                  className="w-full"
                />
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className="col-md-6 flex flex-col justify-center">
              <p className="text-[1.4rem] leading-[2rem] text-[#757474] mb-[1rem]">
                <img
                  alt=""
                  src="https://vnfam.trienlamso.com/DataFiles/images/about/3.png"
                  className="w-full"
                />
              </p>
            </div>

            <div className="col-md-6 flex flex-col justify-center">
              <h4 className="text-[1.6rem] text-[#222]">5. Khả năng phát triển và tiếp cận công chúng mở rộng</h4>

              <p className="text-[1.4rem] leading-[2rem] text-[#757474] mb-[1rem]">
                Khả năng phát triển và tiếp cận công chúng mở rộng: Các không gian
                triển lãm mỹ thuật ảo giúp nghệ sĩ, các nhà tổ chức triển lãm mỹ
                thuật và bảo tàng tiếp cận một đối tượng khán giả rộng lớn hơn
                trên phạm vi toàn cầu.
              </p>
            </div>
          </div>

          <p className="text-[1.4rem] leading-[2rem] text-[#757474] mb-[1rem]">
            Bảo tàng Mỹ thuật Việt Nam cùng với Công ty VietsoftPro thiết lập
            Không gian trưng bày mỹ thuật trên nền tảng số với mong muốn tạo ra
            một sân chơi mới trong lĩnh vực mỹ thuật, vừa có thể giúp các nghệ sĩ
            trưng bày, giới thiệu, quảng bá, lưu giữ tác phẩm của mình, vừa có thể
            giao lưu, kết nối tăng cơ hội gặp gỡ khách hàng trong nước và quốc tế.
          </p>
        </div>
      </>
  );
}

export default About;
