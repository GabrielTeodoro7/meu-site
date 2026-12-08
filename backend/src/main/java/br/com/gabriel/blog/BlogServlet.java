package br.com.gabriel.blog;

import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;

/**
 * Blog do Gabriel — servlet de exemplo (uso futuro).
 *
 * O site no ar é estático (GitHub Pages) e não precisa deste backend.
 * Este servlet existe para manter o mesmo padrão dos projetos do Gabriel
 * (Aprimore 7.0 e LaunchControl: Java 25 + Jakarta Servlet + MySQL, Maven WAR)
 * caso ele queira ligar uma API no futuro.
 */
@WebServlet("/api/sobre")
public class BlogServlet extends HttpServlet {
    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp)
            throws ServletException, IOException {
        resp.setContentType("application/json;charset=UTF-8");
        resp.getWriter().write(
            "{\"nome\":\"Gabriel Teodoro\",\"github\":\"GabrielTeodoro7\"," +
            "\"site\":\"https://gabrielteodoro7.github.io/meu-site/\"}");
    }
}
