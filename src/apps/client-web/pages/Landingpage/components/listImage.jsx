import { useState, useEffect, useMemo, useRef } from "react";
import LayoutLandingpage from "./LayoutLandingpage";
import { getMediaList, deleteMedia } from "@/api/mediaApi";

import CreateMediaModal from "@/components/MetadataCreateModal";
import EditMediaModal from "@/components/MetadataEditModal";

function Profile() {
  const [myImages, setMyImages] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const [pagination, setPagination] = useState(null);

  // popup chi tiết
  const [selectedImage, setSelectedImage] = useState(null);

  // popup tạo mới
  const [showCreatePopup, setShowCreatePopup] = useState(false);

  // popup sửa metadata
  const [showEditPopup, setShowEditPopup] = useState(false);

  const [searchText, setSearchText] = useState("");
  const [debounced, setDebounced] = useState("");
  const [searchPage, setSearchPage] = useState(1);

  // cache các page đã load để search
  const mediaCacheRef = useRef(new Map()); // key: page, value: results[]
  const [cacheVersion, setCacheVersion] = useState(0);

  // load danh sách
  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(searchText.trim().toLowerCase()), 250);
    return () => clearTimeout(t);
  }, [searchText]);

  useEffect(() => {
    setSearchPage(1);
  }, [debounced]);

  const fetchData = async (p = page) => {
    try {
      const data = await getMediaList({
        page: p,
        page_size: pageSize,
      });

      const results = data.results || [];
      setPagination(data.pagination);

      // cập nhật cache theo page
      mediaCacheRef.current.set(p, results);
      setCacheVersion((v) => v + 1);

      // UI list theo page hiện tại
      if (p === page) setMyImages(results);
    } catch (err) {
      console.error("Lỗi khi tải danh sách media:", err);
    } finally {
      setLoading(false);
    }
  };

  const isSearching = !!debounced;

  useEffect(() => {
    if (!debounced) return;
    const total = pagination?.total_pages;
    if (!total) return;

    let cancelled = false;

    const run = async () => {
      const concurrency = 3;

      // gom các page chưa có trong cache
      const need = [];
      for (let p = 1; p <= total; p++) {
        if (!mediaCacheRef.current.has(p)) need.push(p);
      }

      // gọi theo batch để tránh spam request
      for (let i = 0; i < need.length; i += concurrency) {
        if (cancelled) return;
        const batch = need.slice(i, i + concurrency);
        await Promise.all(batch.map((p) => fetchData(p).catch(() => null)));
      }
    };

    run();

    return () => {
      cancelled = true;
    };
  }, [debounced, pagination?.total_pages]);

  const cachedAll = useMemo(() => {
    void cacheVersion;
    return Array.from(mediaCacheRef.current.values()).flat();
  }, [cacheVersion]);

  const searchResults = useMemo(() => {
    if (!isSearching) return null;
    return cachedAll.filter((media) => {
      const name =
        media.metadata?.tieu_de ||
        media.title ||
        media.original_filename ||
        "";
      return name.toLowerCase().includes(debounced);
    });
  }, [isSearching, debounced, cachedAll]);

  const totalSearchPages = useMemo(() => {
    if (!isSearching) return 0;
    return Math.max(1, Math.ceil((searchResults?.length || 0) / pageSize));
  }, [isSearching, searchResults?.length, pageSize]);

  const visibleList = useMemo(() => {
    if (!isSearching) return myImages;

    const start = (searchPage - 1) * pageSize;
    const end = start + pageSize;
    return (searchResults || []).slice(start, end);
  }, [isSearching, myImages, searchResults, searchPage, pageSize]);

  useEffect(() => {
      fetchData();
  }, [page, pageSize]);

  // Xóa media
  const handleDelete = async (id) => {
    if (!confirm("Bạn có chắc chắn muốn xóa ảnh này?")) return;

    await deleteMedia(id);
    await fetchData();
    setShowEditPopup(false);
  };

  if (loading) {
    return (
      <LayoutLandingpage>
        <div className="bg-gray-100 h-[5.2rem]">
          <div className="container_base">
            <div className="flex items-center h-[5.2rem]">
              <h1 className="text-[1.6rem] uppercase">Danh sách tranh</h1>
            </div>
          </div>
        </div>
        <div className="container_base mt-8 text-center">Đang tải...</div>
      </LayoutLandingpage>
    );
  }

  return (
    <LayoutLandingpage>
      {/* Header */}
      <div className="bg-gray-100 h-[5.2rem]">
        <div className="container_base">
          <div className="flex items-center h-[5.2rem]">
            <h1 className="text-[1.6rem] uppercase">Danh sách tranh của tôi</h1>
          </div>
        </div>
      </div>

      {/* nút tạo mới */}
      <div className="container_base mt-6">
        <div className="createButton" onClick={() => setShowCreatePopup(true)}>
          Tạo tranh mới
        </div>
      </div>

      {/* danh sách hình */}
      <div className="container_base mt-6">
        <input
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          placeholder="Tìm theo tiêu đề / tên file..."
          className="w-full max-w-[520px] px-3 py-2 border border-gray-300 rounded-md"
        />
        {isSearching && (
          <div className="text-sm text-gray-600 mt-2">
            Đang tìm: “{searchText}” — đã cache {cachedAll.length} items
          </div>
        )}
      </div>
      <div className="container_base mt-6 pb-8">
        <div className="grid grid-cols-4 gap-6">
          {visibleList?.map((image) => (
            <div key={image.id} className="exhibitionBox">
              <div
                className="exhibitionBox__image2"
                style={{
                  backgroundImage: `url(${
                    image.thumbnail 
                      ? image.thumbnail + '&width=250' 
                      : image.file_url
                  })`
                }}
              ></div>

              <div className="exhibitionBox__text">
                <div className="exhibitionBox__text__title">
                  {image.metadata?.tieu_de || "Không có tiêu đề"}
                </div>
                <div className="exhibitionBox__text__author">
                  {image.metadata?.tac_gia || "Tác giả ẩn danh"}
                </div>
              </div>

              {/* nút mở chi tiết */}
              <div
                className="exhibitionBox__button"
                onClick={() => {
                  setSelectedImage(image);
                  setShowEditPopup(true);
                }}
              >
                Chi tiết
              </div>
            </div>
          ))}
        </div>
      </div>

      {(pagination || isSearching) && (
        <div className="flex justify-center items-center gap-4 mt-6">
          <button
            className="createButton"
            disabled={isSearching ? searchPage <= 1 : !pagination?.has_prev}
            onClick={() => {
              if (isSearching) setSearchPage((p) => Math.max(1, p - 1));
              else setPage((p) => Math.max(1, p - 1));
            }}
          >
            Prev
          </button>

          <span className="text-lg">
            {isSearching
              ? `KQ ${searchPage} / ${totalSearchPages} (đã tải ${cachedAll.length} items)`
              : `Page ${pagination.page} / ${pagination.total_pages}`}
          </span>

          <button
            className="createButton"
            disabled={isSearching ? searchPage >= totalSearchPages : !pagination?.has_next}
            onClick={() => {
              if (isSearching) setSearchPage((p) => Math.min(totalSearchPages, p + 1));
              else setPage((p) => p + 1);
            }}
          >
            Next
          </button>
        </div>
      )}

      {/* ========== POPUP TẠO MỚI ========== */}
      <CreateMediaModal
        show={showCreatePopup}
        onClose={() => setShowCreatePopup(false)}
        onSuccess={fetchData}
      />

      {/* ========== POPUP SỬA ========== */}
      <EditMediaModal
        show={showEditPopup}
        image={selectedImage}
        onClose={() => setShowEditPopup(false)}
        onSuccess={fetchData}
      />
    </LayoutLandingpage>
  );
}

export default Profile;
