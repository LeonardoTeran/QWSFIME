import sys
from backend_test import QMSAPITester

def main():
    tester = QMSAPITester(base_url="http://localhost:8000/api")
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())
