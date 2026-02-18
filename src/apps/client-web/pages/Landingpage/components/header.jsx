import { Link } from "react-router-dom";
import logo from '@/assets/images/logo.webp';
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Modal from "@/apps/client-web/component/Modal";

import { login, signup, logout, initCurrentUser } from "../../../../../api/authApi";

function Header() {
    const navigate = useNavigate();

    const [navToggle, setNavToggle] = useState(false);

    const [showModalRegister, setShowModalRegister] = useState(false);
    const [showModalLogin, setShowModalLogin] = useState(false);
    const [showModalForget, setShowModalForget] = useState(false);

    const [loginError, setLoginError] = useState("");
    const [registerError, setRegisterError] = useState("");
    const [forgotError, setForgotError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const [loading, setLoading] = useState(false);

    const [formLogin, setFormLogin] = useState({ email: "", password: "" });
    const [formRegister, setFormRegister] = useState({
        email: "",
        password: "",
        confirmPassword: "",
    });
    const [formForgot, setFormForgot] = useState({ email: "" });

    const [user, setUser] = useState(null);
    const [dropdownOpen, setDropdownOpen] = useState(false);


    useEffect(() => {
        async function loadUser() {
            const userInfo = await initCurrentUser();
            if (userInfo) {
                setUser(userInfo);
            } else {
                setUser(null);
            }
        }
        loadUser();
    }, []);


    const handleInput = (setter) => (e) => {
        setter((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleRegisterClick = () => {
        setShowModalRegister(true);
        setShowModalLogin(false);
        setNavToggle(false);
    };

    const handleLoginClick = () => {
        setShowModalLogin(true);
        setShowModalRegister(false);
        setNavToggle(false);
    };

    const handleForgetClick = () => {
        setShowModalForget(true);
        setShowModalLogin(false);
    };

    // ========== ĐĂNG KÝ ==========
    const submitRegister = async (e) => {
        e.preventDefault();
        setRegisterError("");
        setSuccessMessage("");

        if (formRegister.password !== formRegister.confirmPassword) {
            setRegisterError("Mật khẩu xác nhận không trùng khớp");
            return;
        }

        try {
            setLoading(true);
            await signup(formRegister.email, formRegister.password);
            setSuccessMessage("Đăng ký thành công! Hãy đăng nhập.");
            setShowModalRegister(false);
            setShowModalLogin(true);
        } catch (err) {
            setRegisterError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // ========== ĐĂNG NHẬP ==========
    const submitLogin = async (e) => {
        e.preventDefault();
        setLoginError("");
        try {
            setLoading(true);
            await login(formLogin.email, formLogin.password);
            
            setShowModalLogin(false);

            // Optional: load thông tin user
            const userInfo = await initCurrentUser();
            if (userInfo) {
                setUser(userInfo);
            } else {
                setUser(null);
            }

            navigate("/");
        } catch (err) {
            setLoginError(err.message);
        } finally {
            setLoading(false);
        }
    };

    // ========== LẤY LẠI MẬT KHẨU ==========
    const submitForgot = async (e) => {
        e.preventDefault();
        setForgotError("");

        try {
            // API chưa có → mình để placeholder
            setSuccessMessage("Nếu email tồn tại, hệ thống sẽ gửi liên kết reset mật khẩu.");
            setShowModalForget(false);
        } catch (err) {
            setForgotError("Không thể gửi yêu cầu.");
        }
    };

    return (
        <>
            <div>
                <div className="border-b border-gray-200">
                    <div className="nav bg-white h-[4rem] flex items-center justify-between container_base ">
                        <div
                            className="nav-logo cursor-pointer"
                            onClick={() => navigate("/landing-page")}
                        >
                            <img src={logo} alt="logo" className="h-[54px]" />
                        </div>

                        <div className="nav-menu">
                            <ul className="flex items-center justify-center gap-12 uppercase text-[1rem]">
                                <li><Link to="/">Trang chủ</Link></li>
                                <li><Link to="/list-exhibition">Triển lãm</Link></li>
                                <li><Link to="/news-events">Tin tức & sự kiện</Link></li>
                                <li><Link to="/guide-usage">Hướng dẫn sử dụng</Link></li>
                                <li><Link to="/contact">Liên hệ</Link></li>
                            </ul>
                        </div>

                        <div className="language-select text-[1.2rem]">
                            <select>
                                <option value="en">English</option>
                                <option value="vi">Vietnamese</option>
                            </select>
                        </div>

                        <div className="relative group">
                            {/* Nếu CHƯA LOGIN → hiện Đăng nhập */}
                            {!user ? (
                                <div
                                    className="text-[1rem] cursor-pointer"
                                    onClick={handleLoginClick}
                                >
                                    ĐĂNG NHẬP
                                </div>
                            ) : (
                                <div className="flex items-center gap-2 cursor-pointer select-none">
                                    <img
                                        src={user.avatar || "/images/default-avatar.png"}
                                        className="w-9 h-9 rounded-full border"
                                        alt="avatar"
                                    />
                                    <span className="font-semibold text-[1rem]">
                                        {user.username || user.email}
                                    </span>

                                    {/* DROPDOWN — bật khi hover */}
                                    <div
                                        className="
                                            absolute top-8 mt-3 w-48 bg-white shadow-lg rounded-lg border
                                            py-2 z-50 opacity-0 invisible
                                            group-hover:opacity-100 group-hover:visible
                                            transition-all duration-200
                                        "
                                    >
                                        <div
                                            className="px-4 py-2 hover:bg-gray-100 cursor-pointer text-[1rem]"
                                            onClick={() => navigate("/create-exhibition")}
                                        >
                                            ➕ Tạo Triển Lãm
                                        </div>
                                        <div
                                            className="px-4 py-2 hover:bg-gray-100 cursor-pointer text-[1rem]"
                                            onClick={() => navigate("/my-exhibition")}
                                        >
                                            Triển lãm của tôi
                                        </div>
                                        <div
                                            className="px-4 py-2 hover:bg-gray-100 cursor-pointer text-[1rem]"
                                            onClick={() => navigate("/my-image")}
                                        >
                                            Tranh của tôi
                                        </div>
                                        <div
                                            className="px-4 py-2 hover:bg-red-100 text-red-600 cursor-pointer text-[1rem]"
                                            onClick={async () => {
                                                await logout();
                                                setUser(null);
                                                navigate("/");
                                            }}
                                        >
                                            Đăng xuất
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {successMessage && (
                    <div className="p-4 text-green-600 text-center">{successMessage}</div>
                )}

                {/* ========== MODAL ĐĂNG KÝ ========== */}
                <Modal isVisible={showModalRegister} onClose={() => setShowModalRegister(false)}>
                    <div className="modalRegister__title">ĐĂNG KÝ</div>

                    <form className="modalRegister__form" onSubmit={submitRegister}>
                        <label className="modalRegister__form__label">Email đăng ký</label>
                        <input
                            type="text"
                            name="email"
                            placeholder="example@gmail.com"
                            className="modalRegister__form__input"
                            value={formRegister.email}
                            onChange={handleInput(setFormRegister)}
                        />

                        <label className="modalRegister__form__label">Mật khẩu</label>
                        <input
                            type="password"
                            name="password"
                            placeholder="Nhập mật khẩu"
                            className="modalRegister__form__input"
                            value={formRegister.password}
                            onChange={handleInput(setFormRegister)}
                        />

                        <label className="modalRegister__form__label">Xác nhận mật khẩu</label>
                        <input
                            type="password"
                            name="confirmPassword"
                            placeholder="Nhập lại mật khẩu"
                            className="modalRegister__form__input"
                            value={formRegister.confirmPassword}
                            onChange={handleInput(setFormRegister)}
                        />

                        {registerError && <div className="modalRegister__form__error">{registerError}</div>}

                        <button className="modalRegister__form__button" disabled={loading}>
                            {loading ? "Đang xử lý..." : "Đăng ký"}
                        </button>
                    </form>

                    <div className="modalRegister__have">Bạn đã có tài khoản?</div>
                    <div className="modalRegister__login" onClick={handleLoginClick}>
                        ĐĂNG NHẬP
                    </div>
                </Modal>

                {/* ========== MODAL ĐĂNG NHẬP ========== */}
                <Modal isVisible={showModalLogin} onClose={() => setShowModalLogin(false)}>
                    <div className="modalRegister__title">ĐĂNG NHẬP</div>

                    <form className="modalRegister__form" onSubmit={submitLogin}>
                        <label className="modalRegister__form__label">Email đăng ký</label>
                        <input
                            type="text"
                            name="email"
                            placeholder="example@gmail.com"
                            className="modalRegister__form__input"
                            value={formLogin.email}
                            onChange={handleInput(setFormLogin)}
                        />

                        <label className="modalRegister__form__label">Mật khẩu</label>
                        <input
                            type="password"
                            name="password"
                            placeholder="Nhập mật khẩu"
                            className="modalRegister__form__input"
                            value={formLogin.password}
                            onChange={handleInput(setFormLogin)}
                        />

                        {loginError && <div className="modalRegister__form__error">{loginError}</div>}

                        <div className="modalRegister__form__Userforget" onClick={handleForgetClick}>
                            Quên mật khẩu
                        </div>

                        <button className="modalRegister__form__button" disabled={loading}>
                            {loading ? "Đang xử lý..." : "ĐĂNG NHẬP"}
                        </button>
                    </form>

                    <div className="modalRegister__have">Bạn chưa có tài khoản?</div>
                    <div className="modalRegister__login" onClick={handleRegisterClick}>
                        ĐĂNG KÝ TÀI KHOẢN
                    </div>
                </Modal>

                {/* ========== MODAL QUÊN MẬT KHẨU ========== */}
                <Modal isVisible={showModalForget} onClose={() => setShowModalForget(false)}>
                    <div className="modalRegister__title">LẤY LẠI MẬT KHẨU</div>

                    <form className="modalRegister__form" onSubmit={submitForgot}>
                        <label className="modalRegister__form__label">Email bạn đã đăng ký</label>
                        <input
                            type="text"
                            name="email"
                            placeholder="example@gmail.com"
                            className="modalRegister__form__input"
                            value={formForgot.email}
                            onChange={handleInput(setFormForgot)}
                        />

                        <button className="modalRegister__form__button">
                            XÁC NHẬN EMAIL
                        </button>
                    </form>
                </Modal>
            </div>
        </>
    );
}

export default Header;
