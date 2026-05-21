from backend import create_app

app = create_app()

if __name__ == '__main__':
    print("Starting Modular Student Result Management System Backend...")
    app.run(debug=True, port=5000)
