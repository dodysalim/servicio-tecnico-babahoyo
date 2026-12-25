// Los enlaces antiguos al panel (/#panel) y los de recuperar contraseña siguen funcionando.
if (/^#panel$|[#&](access_token|error)=/.test(location.hash)) location.replace("gestion.html" + location.hash);
document.documentElement.classList.add("js");
