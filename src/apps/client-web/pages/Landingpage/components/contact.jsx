import { useState } from "react";
import LayoutLandingpage from "./LayoutLandingpage";

function Contact() {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    subject: "",
    content: "",
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    // Handle form submission here
    console.log("Form submitted:", formData);
  };

  return (
    <LayoutLandingpage>
      <div className="bg-white py-16">
        <div className="container_base px-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            {/* Left Section - Contact Information */}
            <div>
              <h2 className="text-[1.8rem] font-bold text-orange-500 mb-4">
                LIÊN HỆ VỚI CHÚNG TÔI
              </h2>
              <p className="text-[1.4rem] text-gray-700 mb-8">
                Bạn có bất kỳ câu hỏi nào? hãy liên hệ với chúng tôi.
              </p>

              <div className="space-y-6">
                {/* Address */}
                <div className="flex items-start gap-3">
                  <svg
                    className="w-6 h-6 text-gray-600 mt-1"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                  </svg>
                  <p className="text-[1.4rem] text-gray-700">
                    66 Nguyễn Thái Học, Ba Đình, Hà Nội, Việt Nam
                  </p>
                </div>

                {/* Phone */}
                <div className="flex items-start gap-3">
                  <svg
                    className="w-6 h-6 text-gray-600 mt-1"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                    />
                  </svg>
                  <p className="text-[1.4rem] text-gray-700">
                    (024) 3823 3084 - 032 666 5664
                  </p>
                </div>

                {/* Email */}
                <div className="flex items-start gap-3">
                  <svg
                    className="w-6 h-6 text-gray-600 mt-1"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    />
                  </svg>
                  <p className="text-[1.4rem] text-gray-700">
                    btmtvn@vnfam.vn
                  </p>
                </div>
              </div>

              {/* Social Media Icons */}
              <div className="flex gap-4 mt-8">
                <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center cursor-pointer hover:bg-gray-300 transition">
                  <span className="text-gray-700 font-bold text-xl">f</span>
                </div>
                <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center cursor-pointer hover:bg-gray-300 transition">
                  <span className="text-blue-500 font-bold text-xl">Z</span>
                </div>
              </div>
            </div>

            {/* Right Section - Contact Form */}
            <div className="bg-gray-100 p-8 rounded-lg">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* First Row: Full Name and Email */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <input
                      type="text"
                      name="fullName"
                      value={formData.fullName}
                      onChange={handleChange}
                      placeholder="Họ và tên"
                      className="w-full px-4 py-3 text-[1.4rem] border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-orange-500"
                      required
                    />
                  </div>
                  <div>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="Email"
                      className="w-full px-4 py-3 text-[1.4rem] border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-orange-500"
                      required
                    />
                  </div>
                </div>

                {/* Second Row: Phone and Subject */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="Điện thoại"
                      className="w-full px-4 py-3 text-[1.4rem] border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-orange-500"
                      required
                    />
                  </div>
                  <div>
                    <input
                      type="text"
                      name="subject"
                      value={formData.subject}
                      onChange={handleChange}
                      placeholder="Tiêu đề"
                      className="w-full px-4 py-3 text-[1.4rem] border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-orange-500"
                      required
                    />
                  </div>
                </div>

                {/* Message Textarea */}
                <div>
                  <textarea
                    name="content"
                    value={formData.content}
                    onChange={handleChange}
                    placeholder="Nội dung"
                    rows={6}
                    className="w-full px-4 py-3 text-[1.4rem] border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-orange-500 resize-y"
                    required
                  />
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  className="w-full bg-red-600 text-white uppercase py-4 text-[1.4rem] font-semibold rounded hover:bg-red-700 transition"
                >
                  GỬI TIN NHẮN
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </LayoutLandingpage>
  );
}

export default Contact;
