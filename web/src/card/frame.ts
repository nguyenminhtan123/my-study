import "./frame.css";

const frame = document.createElement("iframe");
frame.src = location.href;
frame.title = "Thiệp cưới";
frame.allow = "autoplay; clipboard-write; gyroscope; accelerometer";
document.title = "Thiệp mời cưới";
document.body.classList.add("frame-page");
document.getElementById("app")!.replaceWith(frame);
