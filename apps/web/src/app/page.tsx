export default function HomePage() {
  return (
    <main className="page">
      <header className="header">
        <a className="logo" href="/">HTC<span>.</span></a>
        <nav aria-label="Main navigation">
          <a href="#about">Giới thiệu</a>
          <a href="#projects">Dự án</a>
          <a href="#services">Dịch vụ</a>
          <a href="#contact">Liên hệ</a>
        </nav>
        <span className="language">VI / EN</span>
      </header>
      <section className="hero">
        <p className="eyebrow">HTC GROUP · CORPORATE WEBSITE</p>
        <h1>Nền tảng phát triển<br />website HTC</h1>
        <p className="intro">Khung dự án đã được khởi tạo. Nội dung chính thức và hình ảnh thương hiệu sẽ được tích hợp sau khi xác minh.</p>
        <a className="cta" href="#about">Khám phá</a>
      </section>
      <section id="about" className="note">
        <p className="eyebrow">DEVELOPMENT FOUNDATION</p>
        <h2>Giai đoạn 4 · Development</h2>
        <p>Đây là màn hình kiểm tra kết nối frontend. Chưa phải giao diện website hoàn thiện.</p>
      </section>
    </main>
  );
}
