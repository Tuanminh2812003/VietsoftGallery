import LayoutLandingpage from "./LayoutLandingpage";
import { getAllNews } from "@/api/newsApi";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

const PAGE_SIZE = 9;

const formatDate = (timestamp) => {
  if (!timestamp) return "";
  const date = new Date(timestamp);
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
};

function News() {
  const [news, setNews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchNews = async () => {
      setLoading(true);
      try {
        const data = await getAllNews(currentPage, PAGE_SIZE);
        console.log(data);
        setNews(data.results);
        setTotalPages(data.pagination?.total_pages || 1);
      } catch (err) {
        console.error("Lỗi khi tải danh sách news:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchNews();
  }, [currentPage]);

  const handlePageChange = (page) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const renderPagination = () => {
    if (totalPages <= 1) return null;

    const pages = [];
    const maxVisiblePages = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    return (
      <div className="flex items-center justify-center gap-2 mt-8 pb-8">
        {/* Nút Previous */}
        <button
          onClick={() => handlePageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className={`px-4 py-2 rounded-md transition-colors ${
            currentPage === 1
              ? "bg-gray-200 text-gray-400 cursor-not-allowed"
              : "bg-white text-gray-700 hover:bg-gray-100 border border-gray-300"
          }`}
        >
          ‹
        </button>

        {/* Trang đầu */}
        {startPage > 1 && (
          <>
            <button
              onClick={() => handlePageChange(1)}
              className="px-4 py-2 rounded-md bg-white text-gray-700 hover:bg-gray-100 border border-gray-300"
            >
              1
            </button>
            {startPage > 2 && <span className="px-2 text-gray-500">...</span>}
          </>
        )}

        {/* Các trang */}
        {pages.map((page) => (
          <button
            key={page}
            onClick={() => handlePageChange(page)}
            className={`px-4 py-2 rounded-md transition-colors ${
              currentPage === page
                ? "bg-blue-600 text-white"
                : "bg-white text-gray-700 hover:bg-gray-100 border border-gray-300"
            }`}
          >
            {page}
          </button>
        ))}

        {/* Trang cuối */}
        {endPage < totalPages && (
          <>
            {endPage < totalPages - 1 && (
              <span className="px-2 text-gray-500">...</span>
            )}
            <button
              onClick={() => handlePageChange(totalPages)}
              className="px-4 py-2 rounded-md bg-white text-gray-700 hover:bg-gray-100 border border-gray-300"
            >
              {totalPages}
            </button>
          </>
        )}

        {/* Nút Next */}
        <button
          onClick={() => handlePageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className={`px-4 py-2 rounded-md transition-colors ${
            currentPage === totalPages
              ? "bg-gray-200 text-gray-400 cursor-not-allowed"
              : "bg-white text-gray-700 hover:bg-gray-100 border border-gray-300"
          }`}
        >
          ›
        </button>
      </div>
    );
  };

  return (
    <LayoutLandingpage>
      <div className="bg-white">
        <div className="container_base ">
          <div className="flex items-center h-[5.2rem]">
            <h1 className="text-[1.6rem] uppercase">Tin tức & sự kiện</h1>
          </div>
          {loading ? (
            <div className="text-center">Đang tải...</div>
          ) : (
            <>
              <div className="list-news grid grid-cols-3 gap-4">
                {news?.map((item) => (
                  <div
                    key={item.id}
                    className="news-item bg-[#f5f5f5] flex flex-col justify-between"
                    onClick={() => navigate(`/news-events/${item.slug}`)}
                  >
                    <img
                      src={item.image_url}
                      alt={item.title}
                      className="w-full h-[260px] object-cover"
                    />
                    <div className="news-item__title text-[22px]">
                      <h2>{item.title}</h2>
                    </div>
                    <div className="flex text-[16px] mt-[40px] justify-between">
                      <p className="text-[16px]">{item.view_count} LƯỢT XEM</p>
                      <p>{formatDate(item.published_at)}</p>
                    </div>
                  </div>
                ))}
              </div>
              {renderPagination()}
            </>
          )}
        </div>
      </div>
    </LayoutLandingpage>
  );
}

export default News;
