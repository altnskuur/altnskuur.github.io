*(pdf only in notion: paste a youtube / drive link instead)*

# Questions

1. Class is a feature and behavior list of a real world assets. 
2.  A class has the same relation to an object that a basic data type has to a variable of that type
3. only to public members of the class → **WRONG**
  <details>
  <summary>CORRECT ANSWER:</summary>

  Soru tam olarak şunu soruyor: *"Bir sınıf tanımında, private olarak belirlenmiş veri veya fonksiyonlara* ***erişilebilir****..."* Senin düşüncen: *"E dışarıdan erişemiyorsak, içerideki public fonksiyonlar vasıtasıyla erişiriz (getter/setter gibi). O yüzden sadece public üyeler erişebilir."*
**Neden sadece public üyeler değil? Eksik olan parça ne?**
Çünkü sınıfın içindeki bir `private` **fonksiyon veya değişken, yine aynı sınıfın içindeki başka bir** `private` **fonksiyon tarafından da çağrılabilir.**

  </details>

4. Here is the answer:

```c++
class leverage {
	private: 
		int crowbar;
	public: 
		void pry();
};
```

1. False
2. Here is the answer:
```c++
leverage lever1;
```

3. A class object and a member of that class
4. Here is the answer:
```c++
lever1.pry();
```

5. Member functions defined inside a class definition are inline by default.
6. Here is the answer:
```c++
class leverage {
	private: 
		int crowbar;
	public: 
		void pry();
		int getcrow() { return crowbar; }
};
```

7. A constructor is executed automatically when an object is defined.
8. A constructor’s name is the same as class name.
9. Here is the answer:
```c++
class leverage {
	private: 
		int crowbar;
	public: 
		leverage() : crowbar(0) { }
		void pry();
		int getcrow() { return crowbar; }
};
```

10. True: In a class you can have more than one constructor with the same name.
11. A member function can always access the data  in the object of which is a member.
12. Here is the answer:
```c++
int getcrow();
```

13. Here is the answer:
```c++
class leverage {
	private: 
		int crowbar;
	public: 
		void pry();
		int getcrow();
};

int leverage::getcrow() { return crowbar; }
```

14. The only technical difference between structures and classes in C++ is that Classes are private by default but structures are public by default.
15. 3 copy of that class’s data items are stored in memory. 1 copy of its member functions.
16. Sending a message to an object is the same as 
17. Classes are useful because they can closely model objects in the real world.
18. False.
19. For the object for which it was called, a const member function can modify only non-const member data.
20. True.
21. 

# Exercises
